#!/usr/bin/env python

from gpiozero import OutputDevice
from time import sleep
from model import Actuator

class Fan(Actuator):
    device: OutputDevice

    def control_actuator(self, state: str) -> str:
        if state == "0":
            self.device.off()
        elif state == "1":
            self.device.on()


if __name__ == "__main__":
    device = OutputDevice(16)
    fan = Fan(device)
    print("turning on fan")
    fan.control_actuator("1")

    sleep(3)

    print("turning off fan")
    fan.control_actuator("0")