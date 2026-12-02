# Security Subsystem (reTerminal)

FastAPI backend + Azure IoT Hub integration for the door-security half of the capstone project. Runs on a Raspberry Pi (reTerminal) and controls:

- **Servo motor** — physical door lock/unlock
- **PIR motion sensor** — detects motion near the door
- **R503/R307 fingerprint sensor** — biometric access (enrollment + matching)

Pushes telemetry to Azure IoT Hub every 30 seconds, listens for direct method commands from the mobile app, and auto-unlocks the door for 5 seconds on a successful fingerprint match.

## Hardware setup

### Pin assignments (BCM/GPIO numbering)

| Component          | GPIO    | reTerminal Grove port | Notes                                                        |
| ------------------ | ------- | --------------------- | ------------------------------------------------------------ |
| Servo motor        | GPIO 12 | `PWM`                 | Hardware PWM preferred (software PWM works with mild jitter) |
| PIR motion sensor  | GPIO 16 | `D16`                 | Yellow wire is the signal line                               |
| Fingerprint sensor | UART    | `UART`                | `/dev/ttyS0` at 57600 baud                                   |

### Wiring

The reTerminal's Grove breakout board supplies **3.3V** on the digital ports (not 5V). This works fine for the R503/R307 fingerprint sensor and most PIR sensors. The servo is on the `PWM` port which has its own dedicated header.

Plug each sensor's Grove cable into the labeled port on the breakout board — no soldering, no jumper wires.

### Permissions

The user running the service needs to be in the right groups for UART, GPIO, and SPI access:

```bash
groups
# should include: dialout gpio i2c spi
```

If any are missing:

```bash
sudo usermod -aG dialout,gpio,i2c,spi gregguu
sudo reboot
```

### Enable UART

The fingerprint sensor needs `/dev/ttyS0` enabled:

```bash
sudo raspi-config
# Interface Options → Serial Port
# - Login shell over serial? No
# - Serial port hardware enabled? Yes
sudo reboot
```

Verify:

```bash
ls -l /dev/ttyS0
# crw-rw---- 1 root dialout ... /dev/ttyS0
```

## Software setup

### Install dependencies

Uses [`uv`](https://docs.astral.sh/uv/) for Python environment management. Install `uv` if you don't have it:

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
source ~/.bashrc
```

Then from the controller directory:

```bash
cd ~/security_subsys/controller
uv sync
```

This installs everything in `pyproject.toml`:

- `fastapi` + `uvicorn` — REST API + ASGI server
- `azure-iot-device` — IoT Hub client
- `gpiozero` — GPIO access
- `pyserial` + `adafruit-circuitpython-fingerprint` — fingerprint sensor
- `python-dotenv` — env config

### Configure environment

Create `.env` in the controller folder:

```bash
nano .env
```

Paste:

```env
IOTHUB_DEVICE_CONNECTION_STRING="HostName=<hub>.azure-devices.net;DeviceId=security-device;SharedAccessKey=<key>"
TELEMETRY_INTERVAL_SEC=30
```

The connection string MUST be wrapped in double quotes — the `;` characters break it otherwise.

### Run manually (for testing)

```bash
uv run fastapi run app.py
```

You should see:

```
👁️  Fingerprint polling loop started
👁️  PIR motion callbacks registered
🔌 Connecting to Azure IoT Hub...
✅ Connected to IoT Hub
🔓 Auto-relock after fingerprint match: 5s
👁️  Fingerprint scanning: enabled=True
📤 Sent (startup): door=True, motion=False, enrolled=N
```

Stop with `Ctrl+C`.

### Run as a systemd service (production)

Create `/etc/systemd/system/security-backend.service`:

```ini
[Unit]
Description=Security Subsystem Backend (FastAPI + Azure IoT)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=gregguu
WorkingDirectory=/home/gregguu/security_subsys/controller
ExecStart=/home/gregguu/.local/bin/uv run uvicorn app:app --host 0.0.0.0 --port 8000
Environment=PYTHONUNBUFFERED=1
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable security-backend
sudo systemctl start security-backend
sudo systemctl status security-backend
```

View live logs:

```bash
journalctl -u security-backend -f
```

## Features

### Auto-unlock on fingerprint match

When an enrolled finger is detected:

1. Door auto-unlocks (servo rotates to unlock position)
2. Telemetry pushed immediately to IoT Hub
3. 5-second timer starts
4. Door auto-relocks at the end
5. Telemetry pushed again

If the user manually locks/unlocks during the 5-second window (via the mobile app), the pending relock is cancelled — explicit action takes priority.

### Continuous fingerprint polling

A background thread polls the fingerprint sensor every 100ms. No need to call any "scan now" endpoint — just place your finger and it works. Has a 6-second debounce after each match so holding a finger doesn't trigger multiple unlocks.

### Motion event callbacks

Uses `gpiozero`'s event callbacks (`when_motion`, `when_no_motion`) for instant motion telemetry. As soon as the PIR detects movement, telemetry is pushed — no waiting for the next 30s tick.

### Fingerprint enrollment

Enroll a new fingerprint via the mobile app or direct method. The sensor stores up to 127 templates in flash memory, which persist across reboots.

## Direct method API

The reterminal listens for these direct method calls from IoT Hub:

| Method                | Payload                                           | Description                     |
| --------------------- | ------------------------------------------------- | ------------------------------- |
| `LockDoor`            | `{}`                                              | Lock the door                   |
| `UnlockDoor`          | `{}`                                              | Unlock the door                 |
| `EnrollFingerprint`   | `{"fingerId": 1-127}`                             | Start enrollment for an ID      |
| `DeleteFingerprint`   | `{"fingerId": N}`                                 | Remove an enrolled ID           |
| `CancelEnrollment`    | `{}`                                              | Abort an in-progress enrollment |
| `SimulateFingerprint` | `{"matched": true/false}`                         | Fake a scan for demos           |
| `is_online`           | `{}`                                              | Health check, returns deviceId  |
| `control_actuator`    | `{"actuator": "servo", "state": "lock"/"unlock"}` | Generic actuator control        |

### Test from the command line

```bash
# Lock the door
az iot hub invoke-device-method \
  --hub-name capstone-lvg-iot-hub \
  --device-id security-device \
  --method-name LockDoor

# Enroll fingerprint ID 5
az iot hub invoke-device-method \
  --hub-name capstone-lvg-iot-hub \
  --device-id security-device \
  --method-name EnrollFingerprint \
  --method-payload '{"fingerId": 5}'

# Watch telemetry in real-time
az iot hub monitor-events \
  --hub-name capstone-lvg-iot-hub \
  --device-id security-device
```

## Local HTTP endpoints

Also exposes a FastAPI on `http://<pi-ip>:8000` for local testing without IoT Hub:

| Endpoint                     | Method  | Description                                                     |
| ---------------------------- | ------- | --------------------------------------------------------------- |
| `/read/{sensor_id}`          | GET     | Read a sensor (`fingerprint`, `motion`)                         |
| `/control/{actuator_id}`     | PUT     | Control an actuator (`servo`) with `{"state": "lock"/"unlock"}` |
| `/fingerprint/scanning`      | GET/PUT | Get/set the polling loop on/off                                 |
| `/fingerprint/enroll`        | POST    | Start enrollment with `{"finger_id": N}`                        |
| `/fingerprint/enroll/status` | GET     | Check enrollment progress                                       |
| `/fingerprint/enroll/{id}`   | DELETE  | Remove an enrolled fingerprint                                  |

## Telemetry shape

Telemetry sent to IoT Hub every 30 seconds (and on every event):

```json
{
  "deviceId": "security-device",
  "timestamp": "2026-05-25T19:30:00.000Z",
  "doorLocked": true,
  "motionDetected": false,
  "lastFingerprint": {
    "matched": true,
    "id": 3,
    "confidence": 156,
    "message": "Match found"
  },
  "enrolledIds": [1, 2, 3],
  "enrollment": {
    "state": "idle",
    "fingerId": null,
    "message": ""
  }
}
```

## Troubleshooting

### Service won't start

Check the status:

```bash
sudo systemctl status security-backend
```

Common causes:

- Missing `.env` file or wrong path
- Connection string not wrapped in double quotes (the `;` breaks it)
- Wrong `WorkingDirectory` in the service file
- Dependencies not installed (`uv sync` not run)

### "Not authorized" connecting to IoT Hub

The shared access key has likely been rotated. Get the new one from a teammate or the Azure Portal, update `.env`, and restart the service:

```bash
sudo systemctl restart security-backend
```

### Two devices fighting over the same identity

If telemetry is jumping between different shapes (e.g. door state flipping rapidly), there's likely a second client (laptop simulator) connected as `security-device`. Stop the simulator on your laptop, or have someone rotate the device key in the Azure Portal to invalidate the rogue client.
