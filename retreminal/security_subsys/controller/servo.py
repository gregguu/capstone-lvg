from gpiozero import Servo
from time import sleep
from model import Actuator


class ServoMotor(Actuator):
    device: Servo
    state: str = "locked"

    def control_actuator(self, state: str) -> str:
        if state == "unlock":
            self.device.value = 1
            sleep(0.5)
            self.device.detach()
            self.state = "unlocked"
        elif state == "lock":
            self.device.value = -1
            sleep(0.5)
            self.device.detach()
            self.state = "locked"
        return self.state


if __name__ == "__main__":
    servo = Servo(12, initial_value=None)
    controller = ServoMotor(device=servo)

    print("Moving to lock...")
    print("State:", controller.control_actuator("lock"))
    sleep(2)

    print("Moving to unlock...")
    print("State:", controller.control_actuator("unlock"))
    sleep(2)

    print("Moving to lock...")
    print("State:", controller.control_actuator("lock"))
