"""
🔒 SECURITY SUBSYSTEM CONTROLLER

FastAPI backend running on the reTerminal Raspberry Pi. Drives the security
subsystem hardware (servo lock, PIR motion sensor, R503/R307 fingerprint sensor)
and pushes telemetry to Azure IoT Hub.

Hardware pin assignments (BCM/GPIO numbering — these match the Grove breakout
board's port labels):
    - Servo motor:       GPIO 12 (D12 / PWM Grove port)
    - PIR motion sensor: GPIO 16 (D16 Grove port)
    - Fingerprint:       UART  (/dev/ttyS0 — physical pins 8/10)

Features:
    - Lock/Unlock the door over IoT direct method
    - Fingerprint enrollment / deletion / cancellation
    - Continuous fingerprint polling — door auto-unlocks on a successful match
    - Auto-relocks AUTO_RELOCK_SECONDS after an auto-unlock
    - Local FastAPI dashboard endpoints for testing without IoT

Run via systemd as the `security-backend.service`. See README.md for setup.
"""

import asyncio
import os
import re
import threading
import time
from datetime import datetime, timezone

import serial
import adafruit_fingerprint
from gpiozero import Servo, MotionSensor
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

from azure.iot.device.aio import IoTHubDeviceClient
from azure.iot.device import MethodResponse, Message

from fingerprint import FingerprintSensor, enroll_finger
from pir import PIRSensor
from servo import ServoMotor

# --- environment configuration ---
load_dotenv()
CONNECTION_STRING = os.getenv("IOTHUB_DEVICE_CONNECTION_STRING")
TELEMETRY_INTERVAL_SEC = int(os.getenv("TELEMETRY_INTERVAL_SEC", "30"))
AUTO_RELOCK_SECONDS = 5
FINGERPRINT_POLL_INTERVAL_SEC = 0.1
FINGERPRINT_MATCH_COOLDOWN_SEC = 6

app = FastAPI(title="Security Subsystem Controller")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Hardware setup
# --------------------------------------------------------------------------
uart = serial.Serial("/dev/ttyS0", baudrate=57600, timeout=1)
finger = adafruit_fingerprint.Adafruit_Fingerprint(uart)
finger_lock = threading.Lock()

# PIR motion sensor: queue_len/threshold smooth out noisy reads
pir = MotionSensor(16, queue_len=10, threshold=0.8)

servo = Servo(12, initial_value=None)

# Sensor/actuator wrapper objects. These come from sibling modules
sensors = {
    "fingerprint": FingerprintSensor(device=finger),
    "motion": PIRSensor(device=pir),
}

actuators = {
    "servo": ServoMotor(device=servo),
}

fingerprint_scanning = {"enabled": True}

# Tracks the multi-step fingerprint enrollment flow so the UI can show progress
enroll_status = {"status": "idle", "message": "", "finger_id": None}

# Current door + motion state single source of truth pushed to IoT Hub
door_locked = True
motion_detected = False
last_fingerprint = None
# Monotonic timestamp of the most recent successful match. Used by the polling
# loop's debounce window so the same finger doesn't trigger multiple unlocks.
last_match_time = 0.0

# IoT Hub clien initialised on FastAPI startup
iot_client: IoTHubDeviceClient | None = None

main_loop: asyncio.AbstractEventLoop | None = None

auto_relock_task: asyncio.Task | None = None


def list_enrolled_ids() -> list[int]:
    ids = []
    with finger_lock:
        for page in range(4):
            if finger.read_templates() != adafruit_fingerprint.OK:
                continue
            ids = list(finger.templates)
            break
    return sorted([i for i in ids if 1 <= i <= 127])


def build_telemetry() -> dict:
    return {
        "deviceId": "security-device",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "doorLocked": door_locked,
        "motionDetected": motion_detected,
        "lastFingerprint": last_fingerprint,
        "enrolledIds": list_enrolled_ids(),
        "enrollment": {
            "state": enroll_status["status"],
            "fingerId": enroll_status["finger_id"],
            "message": enroll_status["message"],
        },
    }


async def send_telemetry(reason: str = "tick"):
    if iot_client is None:
        return
    payload = build_telemetry()
    msg = Message(
        str(payload)
        .replace("'", '"')
        .replace("True", "true")
        .replace("False", "false")
        .replace("None", "null")
    )
    msg.content_type = "application/json"
    msg.content_encoding = "utf-8"
    try:
        await iot_client.send_message(msg)
        print(
            f"📤 Sent ({reason}): door={door_locked}, motion={motion_detected}, "
            f"enrolled={len(payload['enrolledIds'])}"
        )
    except Exception as e:
        print(f"❌ Telemetry send failed: {e}")


# ---------------------------------------------------------------------------
# Auto-unlock-then-relock
# ---------------------------------------------------------------------------
async def auto_unlock_then_relock(reason: str):
    global door_locked

    print(f"🔓 Auto-unlocking for {AUTO_RELOCK_SECONDS}s ({reason})")
    actuators["servo"].control_actuator("unlock")
    door_locked = False
    await send_telemetry(f"auto-unlock: {reason}")

    try:
        await asyncio.sleep(AUTO_RELOCK_SECONDS)
    except asyncio.CancelledError:
        # Manual lock/unlock cancelled us don't relock
        print("⏸  Auto-relock cancelled")
        return

    actuators["servo"].control_actuator("lock")
    door_locked = True
    print("🔒 Auto-relocking after timeout")
    await send_telemetry("auto-relock after timeout")


def schedule_auto_relock(reason: str):
    global auto_relock_task

    if main_loop is None:
        print("⚠️  Cannot schedule auto-relock — event loop not ready")
        return

    def _do_schedule():
        global auto_relock_task
        if auto_relock_task and not auto_relock_task.done():
            auto_relock_task.cancel()
        auto_relock_task = asyncio.create_task(auto_unlock_then_relock(reason))

    # If we're already on the main loop, just schedule directly
    try:
        running_loop = asyncio.get_running_loop()
        if running_loop is main_loop:
            _do_schedule()
            return
    except RuntimeError:
        pass

    # Otherwise we're on a background thread bounce onto the main loop
    main_loop.call_soon_threadsafe(_do_schedule)


def cancel_auto_relock_if_any():
    """Cancel a pending auto-relock (e.g. user manually intervened)."""
    global auto_relock_task
    if auto_relock_task and not auto_relock_task.done():
        auto_relock_task.cancel()
        auto_relock_task = None

# ---------------------------------------------------------------------------
# Motion sensor event handlers
# ---------------------------------------------------------------------------
def on_motion_detected():
    """Called by gpiozero when the PIR fires high. Runs on a background thread."""
    global motion_detected
    motion_detected = True
    print("🚶 Motion detected!")
    if main_loop:
        asyncio.run_coroutine_threadsafe(
            send_telemetry("motion detected"), main_loop
        )


def on_motion_stopped():
    """Called by gpiozero when the PIR returns low."""
    global motion_detected
    motion_detected = False
    print("⏹  Motion cleared")
    if main_loop:
        asyncio.run_coroutine_threadsafe(
            send_telemetry("motion cleared"), main_loop
        )

# ---------------------------------------------------------------------------
# Continuous fingerprint polling 
# ---------------------------------------------------------------------------
def fingerprint_poll_loop():
    global last_fingerprint, last_match_time

    print("👁️  Fingerprint polling loop started")

    while True:
        try:
            # Brief pause between polls — don't hammer the sensor
            time.sleep(FINGERPRINT_POLL_INTERVAL_SEC)

            # Skip if scanning is disabled (currently always enabled by default)
            if not fingerprint_scanning["enabled"]:
                continue

            # Skip if enrollment is in progress (it needs exclusive sensor access)
            if enroll_status["status"] == "running":
                continue

            # Skip if we just matched recently (debounce window)
            if time.monotonic() - last_match_time < FINGERPRINT_MATCH_COOLDOWN_SEC:
                continue

            # Try to grab an image get_image() returns immediately if no finger
            # is touching the sensor, so this is cheap to call in a tight loop.
            with finger_lock:
                if finger.get_image() != adafruit_fingerprint.OK:
                    continue
                # Finger detected convert to template and search the DB
                if finger.image_2_tz(1) != adafruit_fingerprint.OK:
                    print("⚠️  Failed to process fingerprint image")
                    continue
                if finger.finger_search() != adafruit_fingerprint.OK:
                    # No match record the failure and short-circuit
                    print("❌ Fingerprint scanned: no match")
                    last_fingerprint = {
                        "matched": False,
                        "id": None,
                        "confidence": None,
                        "message": "No match found",
                    }
                    if main_loop:
                        asyncio.run_coroutine_threadsafe(
                            send_telemetry("fingerprint no match"), main_loop
                        )
                    # Small cooldown
                    last_match_time = time.monotonic() - (
                        FINGERPRINT_MATCH_COOLDOWN_SEC - 2
                    )
                    continue

                # Match found!
                matched_id = finger.finger_id
                matched_confidence = finger.confidence

            print(
                f"✅ Fingerprint match: ID={matched_id}, "
                f"Confidence={matched_confidence}"
            )

            last_fingerprint = {
                "matched": True,
                "id": int(matched_id),
                "confidence": int(matched_confidence),
                "message": "Match found",
            }
            last_match_time = time.monotonic()

            # Push telemetry and kick off the auto-unlock from the main loop
            if main_loop:
                asyncio.run_coroutine_threadsafe(
                    send_telemetry(f"fingerprint match id={matched_id}"),
                    main_loop,
                )
            schedule_auto_relock(f"fingerprint match (id={matched_id})")

        except Exception as e:
            # Don't let exceptions kill the loop — log and continue
            print(f"⚠️  Fingerprint polling error: {e}")
            time.sleep(1)


# ---------------------------------------------------------------------------
# Enrollment background task
# ---------------------------------------------------------------------------
def run_enrollment(finger_id: int):

    enroll_status["status"] = "running"
    enroll_status["finger_id"] = finger_id
    enroll_status["message"] = "Place finger on sensor..."
    if main_loop:
        asyncio.run_coroutine_threadsafe(
            send_telemetry(f"enroll start id={finger_id}"), main_loop
        )

    success = enroll_finger(sensors["fingerprint"], finger_id)
    if success:
        enroll_status["status"] = "success"
        enroll_status["message"] = f"Enrolled ID {finger_id} successfully!"
    else:
        enroll_status["status"] = "failed"
        enroll_status["message"] = "Enrollment failed"

    if main_loop:
        asyncio.run_coroutine_threadsafe(
            send_telemetry(f"enroll done id={finger_id}"), main_loop
        )

    def _clear():
        time.sleep(5)
        if (
            enroll_status["status"] in ("success", "failed")
            and enroll_status["finger_id"] == finger_id
        ):
            enroll_status["status"] = "idle"
            enroll_status["finger_id"] = None
            enroll_status["message"] = ""
            if main_loop:
                asyncio.run_coroutine_threadsafe(
                    send_telemetry("enroll idle"), main_loop
                )

    threading.Thread(target=_clear, daemon=True).start()


# ---------------------------------------------------------------------------
# IoT Hub direct method handlers
# ---------------------------------------------------------------------------
async def handle_method_request(request):
    """Dispatch incoming direct method calls from IoT Hub.

    Called by the method loop in startup_event for each method request the
    cloud sends. Returns a MethodResponse with status code + payload.
    """
    global door_locked, motion_detected, last_fingerprint
    method = request.name
    payload = request.payload or {}
    print(f"🎛️  Direct method: {method} {payload}")

    try:
        if method == "LockDoor":
            # User explicitly locked
            cancel_auto_relock_if_any()
            actuators["servo"].control_actuator("lock")
            door_locked = True
            await send_telemetry("LockDoor")
            return MethodResponse.create_from_method_request(
                request, 200, {"message": "Door locked"}
            )

        if method == "UnlockDoor":
            # User explicitly unlocked
            cancel_auto_relock_if_any()
            actuators["servo"].control_actuator("unlock")
            door_locked = False
            await send_telemetry("UnlockDoor")
            return MethodResponse.create_from_method_request(
                request, 200, {"message": "Door unlocked"}
            )

        if method == "EnrollFingerprint":
            finger_id = payload.get("fingerId")
            if not isinstance(finger_id, int) or not 1 <= finger_id <= 127:
                return MethodResponse.create_from_method_request(
                    request, 400, {"error": "fingerId must be 1-127"}
                )
            if enroll_status["status"] == "running":
                return MethodResponse.create_from_method_request(
                    request, 409, {"error": "Enrollment already in progress"}
                )
            if finger_id in list_enrolled_ids():
                return MethodResponse.create_from_method_request(
                    request, 409, {"error": f"ID {finger_id} already enrolled"}
                )

            threading.Thread(
                target=run_enrollment, args=(finger_id,), daemon=True
            ).start()
            return MethodResponse.create_from_method_request(
                request,
                200,
                {"message": "Enrollment started", "fingerId": finger_id},
            )

        if method == "DeleteFingerprint":
            finger_id = payload.get("fingerId")
            if not isinstance(finger_id, int):
                return MethodResponse.create_from_method_request(
                    request, 400, {"error": "fingerId required"}
                )
            with finger_lock:
                result = finger.delete_model(finger_id)
            if result == adafruit_fingerprint.OK:
                await send_telemetry(f"delete id={finger_id}")
                return MethodResponse.create_from_method_request(
                    request, 200, {"message": f"Deleted ID {finger_id}"}
                )
            return MethodResponse.create_from_method_request(
                request, 500, {"error": "Delete failed at sensor"}
            )

        if method == "CancelEnrollment":
            if enroll_status["status"] != "running":
                return MethodResponse.create_from_method_request(
                    request, 400, {"error": "No enrollment in progress"}
                )
            enroll_status["status"] = "failed"
            enroll_status["message"] = "Enrollment cancelled."
            await send_telemetry("enroll cancelled")
            return MethodResponse.create_from_method_request(
                request, 200, {"message": "Cancelled"}
            )

        if method == "SimulateFingerprint":
            matched = bool(payload.get("matched", False))
            last_fingerprint = (
                {"matched": True, "id": 1, "confidence": 150, "message": "Match found"}
                if matched
                else {"matched": False, "id": None, "confidence": None, "message": "No match"}
            )
            await send_telemetry(f"sim fp matched={matched}")

            if matched:
                schedule_auto_relock(
                    f"simulated fingerprint match (id={last_fingerprint['id']})"
                )

            return MethodResponse.create_from_method_request(
                request,
                200,
                {"message": "Simulated", "lastFingerprint": last_fingerprint},
            )

        if method == "is_online":
            return MethodResponse.create_from_method_request(
                request, 200, {"online": True, "deviceId": "security-device"}
            )

        if method == "control_actuator":
            actuator = payload.get("actuator")
            state = payload.get("state")
            if actuator == "servo":
                cancel_auto_relock_if_any()
                actuators["servo"].control_actuator(state)
                door_locked = state == "lock"
                await send_telemetry(f"control_actuator servo={state}")
                return MethodResponse.create_from_method_request(
                    request, 200, {"actuator": actuator, "state": state}
                )
            return MethodResponse.create_from_method_request(
                request, 404, {"error": f"Unknown actuator '{actuator}'"}
            )

        return MethodResponse.create_from_method_request(
            request, 404, {"error": f"Unknown method '{method}'"}
        )

    except Exception as e:
        print(f"❌ Method handler error: {e}")
        return MethodResponse.create_from_method_request(
            request, 500, {"error": str(e)}
        )


# ---------------------------------------------------------------------------
# FastAPI endpoints
# ---------------------------------------------------------------------------
@app.get("/read/{sensor_id}")
def read_sensor(sensor_id: str):
    """Manually trigger a sensor read.

    For fingerprint, this is now mostly redundant with the background polling
    loop, but kept for the local dashboard's "scan now" button if it exists.
    """
    global last_fingerprint

    if sensor_id not in sensors:
        raise HTTPException(404, f"Sensor '{sensor_id}' not found")

    if sensor_id == "fingerprint":
        if enroll_status["status"] == "running":
            return {"sensor_id": sensor_id, "reading": "Enrollment in progress"}
        if not fingerprint_scanning["enabled"]:
            return {"sensor_id": sensor_id, "reading": "Scanner disabled"}

        with finger_lock:
            reading = sensors[sensor_id].read_sensor()

        if "Match found" in reading:
            m = re.search(r"ID:\s*(\d+),\s*Confidence:\s*(\d+)", reading)
            if m:
                last_fingerprint = {
                    "matched": True,
                    "id": int(m.group(1)),
                    "confidence": int(m.group(2)),
                    "message": "Match found",
                }
            else:
                last_fingerprint = {
                    "matched": True,
                    "id": None,
                    "confidence": None,
                    "message": "Match found",
                }

            if main_loop:
                asyncio.run_coroutine_threadsafe(
                    send_telemetry(f"fingerprint match: {reading}"), main_loop
                )
            schedule_auto_relock(
                f"fingerprint match (id={last_fingerprint['id']})"
            )
        else:
            last_fingerprint = {
                "matched": False,
                "id": None,
                "confidence": None,
                "message": reading,
            }
            if main_loop:
                asyncio.run_coroutine_threadsafe(
                    send_telemetry(f"fingerprint read: {reading}"), main_loop
                )
    else:
        reading = sensors[sensor_id].read_sensor()

    return {"sensor_id": sensor_id, "reading": reading}


class ActuatorCommand(BaseModel):
    state: str


@app.put("/control/{actuator_id}")
def control_actuator(actuator_id: str, command: ActuatorCommand):
    """Control an actuator via HTTP (used by the local dashboard)."""
    global door_locked
    if actuator_id not in actuators:
        raise HTTPException(404, f"Actuator '{actuator_id}' not found")
    cancel_auto_relock_if_any()
    new_state = actuators[actuator_id].control_actuator(command.state)
    if actuator_id == "servo":
        door_locked = command.state == "lock"
    return {"actuator_id": actuator_id, "state": new_state}


@app.put("/fingerprint/scanning")
def set_fingerprint_scanning(command: ActuatorCommand):
    """Toggle the background fingerprint polling loop on/off."""
    fingerprint_scanning["enabled"] = command.state == "on"
    return {"scanning": fingerprint_scanning["enabled"]}


@app.get("/fingerprint/scanning")
def get_fingerprint_scanning():
    return {"scanning": fingerprint_scanning["enabled"]}


class EnrollRequest(BaseModel):
    finger_id: int


@app.post("/fingerprint/enroll")
def enroll_fingerprint_http(request: EnrollRequest, background_tasks: BackgroundTasks):
    """Start fingerprint enrollment via HTTP."""
    if enroll_status["status"] == "running":
        raise HTTPException(409, "Enrollment already in progress")
    enroll_status["status"] = "idle"
    enroll_status["message"] = ""
    background_tasks.add_task(run_enrollment, request.finger_id)
    return {"status": "started", "finger_id": request.finger_id}


@app.get("/fingerprint/enroll/status")
def get_enroll_status():
    return enroll_status


@app.delete("/fingerprint/enroll/{finger_id}")
def delete_fingerprint_http(finger_id: int):
    """Delete an enrolled fingerprint by ID."""
    with finger_lock:
        result = finger.delete_model(finger_id)
    if result == adafruit_fingerprint.OK:
        return {"status": "deleted", "finger_id": finger_id}
    raise HTTPException(500, "Delete failed")


# ---------------------------------------------------------------------------
# Background loops + lifecycle
# ---------------------------------------------------------------------------
async def telemetry_loop():
    while True:
        await asyncio.sleep(TELEMETRY_INTERVAL_SEC)
        await send_telemetry("tick")


@app.on_event("startup")
async def startup_event():
    global iot_client, main_loop
    main_loop = asyncio.get_event_loop()

    threading.Thread(target=fingerprint_poll_loop, daemon=True).start()

    pir.when_motion = on_motion_detected
    pir.when_no_motion = on_motion_stopped
    print("👁️  PIR motion callbacks registered")

    if not CONNECTION_STRING:
        print("⚠️  IOTHUB_DEVICE_CONNECTION_STRING not set — running FastAPI-only mode")
        return

    print("🔌 Connecting to Azure IoT Hub...")
    iot_client = IoTHubDeviceClient.create_from_connection_string(CONNECTION_STRING)
    await iot_client.connect()
    print("✅ Connected to IoT Hub")
    print(f"🔓 Auto-relock after fingerprint match: {AUTO_RELOCK_SECONDS}s")
    print(f"👁️  Fingerprint scanning: enabled={fingerprint_scanning['enabled']}")

    # Background task to receive and dispatch direct method calls
    async def method_loop():
        while True:
            req = await iot_client.receive_method_request()
            response = await handle_method_request(req)
            await iot_client.send_method_response(response)

    asyncio.create_task(method_loop())
    asyncio.create_task(telemetry_loop())

    await send_telemetry("startup")


@app.on_event("shutdown")
async def shutdown_event():
    """Clean disconnect from IoT Hub."""
    if iot_client:
        print("👋 Disconnecting from IoT Hub...")
        await iot_client.disconnect()