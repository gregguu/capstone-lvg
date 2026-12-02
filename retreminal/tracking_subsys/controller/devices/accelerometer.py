import smbus2
import time
from controller.model import Sensor


class LIS3DHTRBase(Sensor):
	ADDRESS_OPTIONS = [0x18, 0x19]
	def __init__(self, bus=5):
		self.bus = smbus2.SMBus(bus)
		self.ADDRESS = self._find_address()\

		# ENABLE SENSOR (100 Hz, all axes on)
		self.bus.write_byte_data(self.ADDRESS, 0x20, 0x57)

		# Optional: High-resolution mode
		self.bus.write_byte_data(self.ADDRESS, 0x23, 0x08)

	def _find_address(self):
		for addr in self.ADDRESS_OPTIONS:
			try:
				self.bus.write_byte(addr,0x00)
				return addr
			except OSError:
				continue
		raise RuntimeError("LIS3DHTR not found")
		
	def _read_axis(self, reg_low):
		data = self.bus.read_i2c_block_data(self.ADDRESS, reg_low | 0x80, 2)

		value = data[1] << 8 | data[0]

		if value > 32767:
			value -= 65536

		return value
		
	def _read_raw(self):
		x = self._read_axis(0x28)
		y = self._read_axis(0x2A)
		z = self._read_axis(0x2C)
		
		return x, y, z

class AccelXSensor(LIS3DHTRBase):
    UNIT = "g"

    def read_sensor(self) -> str:
        x, _, _ = self._read_raw()
        return f"{x}"


class AccelYSensor(LIS3DHTRBase):
    UNIT = "g"

    def read_sensor(self) -> str:
        _, y, _ = self._read_raw()
        return f"{y}"


class AccelZSensor(LIS3DHTRBase):
    UNIT = "g"

    def read_sensor(self) -> str:
        _, _, z = self._read_raw()
        return f"{z}"

class Accelerometer(LIS3DHTRBase):
	UNIT = "g"
	SCALE = 0.000061  # ±2g mode

	def read_sensor(self):
		x, y, z = self._read_raw()

		x_g = x * self.SCALE
		y_g = y * self.SCALE
		z_g = z * self.SCALE

		magnitude = (x_g**2 + y_g**2 + z_g**2) ** 0.5

		return {
			"x": round(x_g, 4),
			"y": round(y_g, 4),
			"z": round(z_g, 4),
			# possibly useful for UI
			"magnitude": round(magnitude, 4),
			"unit": self.UNIT
		}

if __name__ == "__main__":
    # x_sensor = AccelXSensor()
    # y_sensor = AccelYSensor()
    # z_sensor = AccelZSensor()

	accel_sensor = Accelerometer()
	try:
		while True:

			data = accel_sensor.read_sensor()

			print(f"X: {data['x']} {data['unit']}")
			print(f"Y: {data['y']} {data['unit']}")
			print(f"Z: {data['z']} {data['unit']}")
			print(f"Magnitude: {data['magnitude']} {data['unit']}")
			print("-------------------")
			time.sleep(1)

	except KeyboardInterrupt:
		print("\nStopping accelerometer read.")
