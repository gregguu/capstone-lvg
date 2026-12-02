import serial
import adafruit_fingerprint
from gpiozero import Servo, MotionSensor
from time import sleep
import threading

from fingerprint import FingerprintSensor, enroll_finger
from pir import PIRSensor
from servo import ServoMotor

finger_lock = threading.Lock()


def enrollment_thread(fingerprint_sensor, finger):
    """Runs in background, waits for 'e' key to trigger enrollment."""
    while True:
        try:
            user_input = input()
            if user_input.strip().lower() == "e":
                location = int(input("Enter ID to enroll (1-127): "))
                enroll_finger(fingerprint_sensor, location)
        except (ValueError, EOFError):
            pass


def run_system():
    uart = serial.Serial("/dev/ttyS0", baudrate=57600, timeout=1)
    finger = adafruit_fingerprint.Adafruit_Fingerprint(uart)
    fingerprint_sensor = FingerprintSensor(device=finger)

    pir = MotionSensor(16, queue_len=10, threshold=0.8)
    motion_sensor = PIRSensor(device=pir)

    servo = Servo(12, initial_value=None)
    door = ServoMotor(device=servo)

    door.control_actuator("lock")

    print("System ready.")
    print("- Fingerprint sensor always scanning")
    print("- Motion sensor active")
    print("- Press 'e' + Enter at any time to enroll a new fingerprint")

    motion_paused = False
    last_motion_state = False

    enroll_t = threading.Thread(
        target=enrollment_thread,
        args=(fingerprint_sensor, finger),
        daemon=True
    )
    enroll_t.start()

    while True:
        with finger_lock:
            image_result = finger.get_image()

        if image_result == adafruit_fingerprint.OK:
            print("Finger detected, scanning...")
            with finger_lock:
                result = fingerprint_sensor.read_sensor()
            print(result)

            if "Match found" in result:
                print(door.control_actuator("unlock"))
                sleep(3)
                print(door.control_actuator("lock"))

                print("Motion sensor paused for 60 seconds...")
                motion_paused = True
                sleep(60)
                motion_paused = False
                print("Motion sensor resumed.")
            else:
                print("Access denied.")

        if not motion_paused:
            reading = motion_sensor.read_sensor()
            is_motion = reading == "Motion detected"
            if is_motion != last_motion_state:
                print(reading)
                last_motion_state = is_motion

        sleep(0.2)


if __name__ == "__main__":
    run_system()
