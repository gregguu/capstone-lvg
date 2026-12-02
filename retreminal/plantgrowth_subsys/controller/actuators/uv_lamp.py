#!/usr/bin/env python

from gpiozero import PWMLED
import subprocess
from time import sleep
from model import Actuator

class UvLamp(Actuator):
    device: PWMLED

    def control_actuator(self, state: str) -> str:
        if state == "0":
            self.device.off()
        elif state == "1":
            self.device.on()


if __name__ == "__main__":
    device = PWMLED(12)
    uv_lamp = UvLamp(device)
    print("turning on lamp")
    uv_lamp.control_actuator("1")

    sleep(3)

    print("turning off lamp")
    uv_lamp.control_actuator("0")