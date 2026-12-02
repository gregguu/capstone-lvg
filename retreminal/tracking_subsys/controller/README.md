# Sensor Documentation (reTerminal)
This project integrates three hardware sensors on the Seeed Studio reTerminal (Raspberry Pi CM4):

- GPS (Air530Z)
- Accelerometer (LIS3DHTR)
- Temperature/Humidity (AHT20)

Each sensor is exposed through a unified `Sensor` interface and accessed via the backend API.

# GPS -- Air530Z (UART)
## Overview
- Interface: UART (`/dev/ttyAMA0`)
- Protocol: NMEA sentences
- Parsing: `pynmea2`
- Output: latitude, longitude, fix status

## API Output
``` json
{
  "latitude": 45.123456,
  "longitude": -75.123456,
  "fix": true,
  "unit": "°"
} 
```

## Key Behavior
- Requires GPS fix (can take 30–120s)
- Indoor usage may fail to get a fix
- Uses `$GNGGA` / `$GPGGA` sentences
- `gps_qual` > 0 = valid fix

## Required System Configuration
### Enable UART

``` bash
sudo raspi-config
# Interface Options → Serial Port
# Disable login shell
# Enable hardware serial
```
`/boot/firmware/config.txt`
```
enable_uart=1
dtoverlay=disable-bt
```

`/boot/firmware/cmdline.txt`
```
console=serial0,115200
console=ttyAMA0,115200
```

### Permissions Fix
``` bash
sudo usermod -aG dialout $USER
sudo reboot
```

### Disable Conflicting Services
```
sudo systemctl disable serial-getty@ttyAMA0.service
sudo systemctl mask serial-getty@ttyAMA0.service
```

### Common Issues
- `pynmea2 not found` -> wrong virtual environment
- `/dev/ttyAMA0` resets -> system service conflict
- No GPS fix -> environment (indoors)

# Accelerometer -- LIS3DHTR (I2C)
## Overview
- Interface: I2C (`smbus2`)
- Measures: acceleration along X, Y, Z axes
- Range: ±2g
- Output: acceleration vector + magnitude

## API Output
``` json
{
  "x": 0.1659,
  "y": 0.9350,
  "z": 0.0078,
  "magnitude": 0.9496,
  "unit": "g"
}
```

## Key Behaviors
- Values are in g-force (gravity units)
- At rest:
    - One axis ≈ 1g (gravity)
    - Others ≈ 0g
- Magnitude ≈ 1g when stationary

## Sensor Configuration
- 100 Hz sampling rate
- High-resolution mode enabled

``` python
# CTRL_REG1 → 0x57 (100Hz, all axes enabled)
# CTRL_REG4 → 0x08 (high resolution)
```

## Scaling
Raw values converted using:
``` python
SCALE = 0.000061  # ±2g mode
```

## Notes
- No yaw (rotation around vertical axis) — **hardware limitation**
- Only tilt/orientation can be derived (pitch & roll)
- Noise increases with movement

# AHT20 -- Temperature & Humidity (I2C)
## Overview
- Interface: I2C via Grove
- Measures:
    - Temperature (°C)
    - Humidity (%)
- Driver: `grove.py`

## API Output
(Returns a simple preformatted string)
``` json
Temperature = "23.45"
Humidity = "56.78"
```

## Critical Fix (Driver Patch)

The Grove library is broken on newer Python versions.

MUST patch the I2C bus:

``` python
def bus_write(self, address, data):
    self.instance.write_i2c_block_data(address, data[0], data[1:])

def bus_read(self, address, length):
    return self.instance.read_i2c_block_data(address, 0x00, length)

Bus.write = bus_write
Bus.read = bus_read
```

# Warm-Up Fix
``` python
self.device.read()
time.sleep(0.1)
```
Prevents:

- Constant ~3.12% humidity bug

## Notes
- First read may be invalid
- Sensor stabilizes after initialization
- Requires Grove Base Hat I2C bus

# Backend Integration
Sensors are registered at startup:
``` python
sensors["0"] = TemperatureSensor()
sensors["1"] = HumiditySensor()
sensors["2"] = GPS()
sensors["3"] = Accelerometer()
```

## API Endpoint
### Read Sensor
``` http
GET /read/{sensor_id}
```
### Example
``` json
{
  "sensor": "3",
  "value": {
    "x": 0.16,
    "y": 0.93,
    "z": 0.01
  },
  "unit": "g"
}
```

## Design Notes
- Sensors follow a unified Sensor abstraction
- Each device:
    - Handles its own hardware logic
    - Returns UI-ready values
- GPS and accelerometer return structured JSON
- AHT20 returns formatted strings (for display simplicity)


| Component     | Limitation                                  |
| ------------- | ------------------------------------------- |
| GPS           | Slow first fix, unreliable indoors          |
| Accelerometer | No yaw (needs gyroscope/external input)     |
| AHT20         | Requires manual driver patch                |
| UART          | Conflicts with system services              |

## Data Sheet Links

[Air530Z](./retreminal/tracking_subsys/controller/datasheets/Air530Z_Data_Sheet.pdf)

[LIS3DHTR](./retreminal/tracking_subsys/controller/datasheets/LIS3DHTR_Data_Sheet.pdf)

[AHT20](./retreminal/tracking_subsys/controller/datasheets/AHT20_Data_Sheet.pdf)