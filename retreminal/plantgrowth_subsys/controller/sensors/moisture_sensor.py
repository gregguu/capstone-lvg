#!/usr/bin/env python
import os
import time
from grove.i2c import Bus
from model import Sensor
from grove.adc import ADC

class ADC_Device:
    def __init__(self, port):
        self.adc = ADC()
        self.port = port
    def read(self):
        return self.adc.read(self.port)
    
class MoistureSensor(Sensor):
    device: ADC_Device
    UNIT: "???"

    def read_sensor(self):
        return self.device.read()

if __name__ == "__main__":
    # port A0
    device = ADC_Device(0)

    moisture_sensor = MoistureSensor(device)

    while True:
        moisture = moisture_sensor.read_sensor()

        print('Moisture: ' + str(moisture) + moisture_sensor.UNIT)

        time.sleep(1)