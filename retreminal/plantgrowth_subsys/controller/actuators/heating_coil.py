#!/usr/bin/env python

# For now assuming that the heating coil is a generic device.

from gpiozero import OutputDevice
import subprocess
from time import sleep
from model import Actuator

class HeatingCoil(Actuator):
    device: OutputDevice

    def control_actuator(self, state: str) -> str:
        if state == "0":
            self.device.off()
        elif state == "1":
            self.device.on()


if __name__ == "__main__":
    device = OutputDevice(16)
    heating_coil = HeatingCoil(device)

    print("turning on heating coil")
    heating_coil.control_actuator("1")

    sleep(3)

    print("turning off heating coil")
    heating_coil.control_actuator("0")