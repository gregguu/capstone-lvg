from gpiozero import OutputDevice
from time import sleep

from model import Actuator


class Fan(Actuator):
    device: OutputDevice
    state: str = "off"

    def control_actuator(self, state: str) -> str:
        state = state.lower()

        if state == "on":
            self.device.on()
            self.state = "on"
        elif state == "off":
            self.device.off()
            self.state = "off"
        else:
            return self.state

        return self.state


if __name__ == "__main__":
    relay = OutputDevice(22)

    controller = Fan(device=relay)

    print("Turning fan on...")
    print("State:", controller.control_actuator("on"))
    sleep(2)

    print("Turning fan off...")
    print("State:", controller.control_actuator("off"))
    sleep(10)

    print("Done.")
