#!/usr/bin/env python
import os
import time
from grove.i2c import Bus
from model import Sensor

class AHT20Sensor:
    def __init__(self, address=0x38, bus=1):
        self.address = address

        # I2C bus
        self.bus = Bus(bus)
        
        # init sensor
        self.bus.write_i2c_block_data(self.address, 0xBE, [0x08, 0x00])
        time.sleep(0.02)

    def read(self):
        self.bus.write_i2c_block_data(self.address, 0xAC, [0x33, 0x00])
        time.sleep(0.08)

        data = self.bus.read_i2c_block_data(self.address, 0x00, 7)

        humidity = data[1]
        humidity <<= 8
        humidity += data[2]
        humidity <<= 4
        humidity += (data[3] >> 4)
        humidity /= 1048576.0
        humidity *= 100

        temperature = data[3] & 0x0f
        temperature <<= 8
        temperature += data[4]
        temperature <<= 8
        temperature += data[5]
        temperature = temperature / 1048576.0*200.0-50.0  # Convert to Celsius

        return temperature, humidity


class TemperatureSensor(Sensor):
    device: AHT20Sensor
    UNIT: "°C"

    def read_sensor(self):
        return self.device.read()[0]

class HumiditySensor(Sensor):
    device: AHT20Sensor
    UNIT: "%"

    def read_sensor(self):
        return self.device.read()[1]

if __name__ == "__main__":
    device = AHT20Sensor(bus=4)

    temp_sensor = TemperatureSensor(device)
    hum_sensor = HumiditySensor(device)

    while True:
        temperature = temp_sensor.read_sensor()
        humidity = hum_sensor.read_sensor()

        print('Temperature: ' + str(temperature) + temp_sensor.UNIT)
        print('Humidity: ' + str(humidity) + hum_sensor.UNIT)

        time.sleep(1)