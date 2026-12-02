from gpiozero import MotionSensor
from time import sleep
from model import Sensor


class PIRSensor(Sensor):
    device: MotionSensor
    UNIT = ""

    def read_sensor(self) -> str:
        if self.device.motion_detected:
            return "Motion detected"
        return "No motion"


if __name__ == "__main__":
    pir = MotionSensor(16, queue_len=10, threshold=0.8)
    sensor = PIRSensor(device=pir)

    print("PIR sensor ready")
    last_state = None
    while True:
        reading = sensor.read_sensor()
        if reading != last_state:
            print(reading)
            last_state = reading
        sleep(0.5)
