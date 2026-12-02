from gpiozero import PWMLED
from time import sleep

from model import Actuator


class LED(Actuator):
    device: PWMLED
    state: str = "off"

    def control_actuator(self, state: str) -> str:
        state = state.lower()

        if state == "on":
            self.device.on()
            self.state = "on"
        elif state == "off":
            self.device.off()
            self.state = "off"
        elif state == "pulse":
            self.device.pulse(fade_in_time=1, fade_out_time=1, n=2, background=False)
            self.state = "off"  
        else:
            return self.state

        return self.state


if __name__ == "__main__":
    led = PWMLED(18)

    controller = LED(device=led)

    print("Turning LED on...")
    print("State:", controller.control_actuator("on"))
    sleep(1)

    print("Pulsing LED twice...")
    print("State:", controller.control_actuator("pulse"))

    print("Turning LED off...")
    print("State:", controller.control_actuator("off"))
