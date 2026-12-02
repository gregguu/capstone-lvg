import serial
import adafruit_fingerprint
from model import Sensor


class FingerprintSensor(Sensor):
    device: adafruit_fingerprint.Adafruit_Fingerprint
    UNIT = ""

    def read_sensor(self) -> str:
        """Takes a fingerprint reading and returns match result as string."""
        print("Waiting for finger...")
        while self.device.get_image() != adafruit_fingerprint.OK:
            pass
        if self.device.image_2_tz(1) != adafruit_fingerprint.OK:
            return "Failed to process image"
        if self.device.finger_search() != adafruit_fingerprint.OK:
            return "No match found"
        return f"Match found! ID: {self.device.finger_id}, Confidence: {self.device.confidence}"


def enroll_finger(sensor, location):
    """Enroll a fingerprint at the given location/ID."""
    print(f"Enrolling fingerprint at ID {location}")
    for attempt in [1, 2]:
        print(f"Place finger on sensor (attempt {attempt})...")
        while sensor.device.get_image() != adafruit_fingerprint.OK:
            pass
        if sensor.device.image_2_tz(attempt) != adafruit_fingerprint.OK:
            print("Failed to process image")
            return False
        if attempt == 1:
            print("Remove finger...")
            while sensor.device.get_image() != adafruit_fingerprint.NOFINGER:
                pass
    if sensor.device.create_model() != adafruit_fingerprint.OK:
        print("Failed to create model")
        return False
    if sensor.device.store_model(location) != adafruit_fingerprint.OK:
        print("Failed to store model")
        return False
    print(f"Fingerprint enrolled at ID {location}!")
    return True


if __name__ == "__main__":
    uart = serial.Serial("/dev/ttyS0", baudrate=57600, timeout=1)
    finger = adafruit_fingerprint.Adafruit_Fingerprint(uart)
    sensor = FingerprintSensor(device=finger)

    print("Fingerprint sensor ready")
    print("1. Enroll fingerprint")
    print("2. Read fingerprint")
    choice = input("Choose: ")

    if choice == "1":
        location = int(input("Enter ID (1-127): "))
        enroll_finger(sensor, location)
    elif choice == "2":
        print(sensor.read_sensor())
