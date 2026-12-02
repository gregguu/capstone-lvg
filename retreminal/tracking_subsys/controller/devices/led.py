from gpiozero import PWMLED
from controller.model import Actuator
import time


class LED(Actuator):
    def __init__(self, pin: int):
        super().__init__(PWMLED(pin))
        self.state = "off"

        # Ensure LED starts OFF
        self.device.off()

    def control_actuator(self, state: str) -> str:
        state = state.lower()

        if state not in ["on", "off"]:
            return "Invalid state (use 'on' or 'off')"

        # No change
        if self.state == state:
            return f"No change (LED already {state})"

        # Apply state
        if state == "on":
            self.device.on()
        else:
            self.device.off()

        self.state = state
        return f"LED turned {state}"

if __name__=="__main__":
    led = LED(12)
    led.control_actuator("on")
    time.sleep(0.1)
    led.control_actuator("off")
    time.sleep(0.1)
    led.control_actuator("on")
    time.sleep(0.1)
    led.control_actuator("off")
    pass