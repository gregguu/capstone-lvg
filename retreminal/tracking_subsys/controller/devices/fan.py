from gpiozero import OutputDevice
from controller.model import Actuator
import time

class Fan(Actuator):
    def __init__(self, pin: int):
        super().__init__(OutputDevice(pin))
        self.state = "off"

        # Ensure fan starts OFF
        self.device.off()

    def control_actuator(self, state: str) -> str:
        state = state.lower()

        if state not in ["on", "off"]:
            return "Invalid state (use 'on' or 'off')"

        # No change
        if self.state == state:
            return f"No change (fan already {state})"

        # Apply new state
        if state == "on":
            self.device.on()
        else:
            self.device.off()

        self.state = state
        return f"Fan turned {state}"

if __name__=="__main__":
    fan = Fan(16)
    fan.control_actuator("on")
    time.sleep(2)
    fan.control_actuator("off")
    time.sleep(1)
    fan.control_actuator("on")
    time.sleep(2)
    fan.control_actuator("off")
    pass