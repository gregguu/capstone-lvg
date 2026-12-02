import time
from grove.i2c import Bus
from grove.grove_temperature_humidity_aht20 import GroveTemperatureHumidityAHT20
from controller.model import Sensor

# essentially, there's an issue with versions,
# where older drivers assume that a read and write function are present
# but newer version don't have them

# I had to essentially scratch my brain with AI to figure that out (the provided documentation on the AHT20 is completely worthless)

# --- Runtime patch for Grove I2C wrapper ---
def bus_write(self, address, data):
    self.instance.write_i2c_block_data(address, data[0], data[1:])

def bus_read(self, address, length):
    return self.instance.read_i2c_block_data(address, 0x00, length)

Bus.write = bus_write
Bus.read = bus_read

class AHT20Base(Sensor):
    def __init__(self, bus: int = 4):
        super().__init__(GroveTemperatureHumidityAHT20(bus=bus))

        # Warm-up read (fixes the 3.12% humidity bug)
        self.device.read()
        time.sleep(0.1)

    def _read_raw(self):
        """Returns (temperature, humidity)"""
        return self.device.read()

class TemperatureSensor(AHT20Base):
    UNIT = "°C"

    def read_sensor(self) -> str:
        temperature, _ = self._read_raw()
        return f"{temperature:.2f}"

class HumiditySensor(AHT20Base):
    UNIT = "%"

    def read_sensor(self) -> str:
        _, humidity = self._read_raw()
        return f"{humidity:.2f}" 


if __name__=="__main__":
    sensor1 = TemperatureSensor()
    sensor2 = HumiditySensor()
    try:
        while True:
            result1 = sensor1.read_sensor()
            result2 = sensor2.read_sensor()

            print(f"Temperature: {result1}{sensor1.UNIT}")
            print(f"Humidity: {result2}{sensor2.UNIT}")
            print("---------------------------")

            time.sleep(2)

    except KeyboardInterrupt:
        print("\nStopping sensor read.")
    