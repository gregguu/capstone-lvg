from gpiozero import Device
from time import sleep
from smbus2 import SMBus

from model import Sensor

class AHT20(Device):
    def __init__(self, address=0x38, bus=4):
        self.address = address

        # I2C bus
        self.bus = SMBus(bus)

        # init sensor
        self.bus.write_i2c_block_data(self.address, 0xBE, [0x08, 0x00])
        sleep(0.02)

    def read(self):
        self.bus.write_i2c_block_data(self.address, 0xAC, [0x33, 0x00])
        sleep(0.08)

        data = self.bus.read_i2c_block_data(self.address, 0x00, 7)

        humidity = ((data[1] << 16) | (data[2] << 8) | data[3]) >> 4
        humidity = humidity * 100 / 1048576.0

        temperature = ((data[3] & 0x0F) << 16) | (data[4] << 8) | data[5]
        temperature = temperature * 200 / 1048576.0 - 50

        return temperature, humidity


class TemperatureSensor(Sensor):
    device: AHT20
    UNIT = "°C"

    def read_sensor(self) -> str:
        temperature, _ = self.device.read()
        return f"{temperature:.1f}{self.UNIT}"


class HumiditySensor(Sensor):
    device: AHT20
    UNIT = "%"

    def read_sensor(self) -> str:
        _, humidity = self.device.read()
        return f"{humidity:.1f}{self.UNIT}"


if __name__ == "__main__":
    aht20_device = AHT20(bus=4)

    temp_sensor = TemperatureSensor(device=aht20_device)
    humi_sensor = HumiditySensor(device=aht20_device)

    print("Temperature:", temp_sensor.read_sensor())
    print("Humidity:", humi_sensor.read_sensor())
