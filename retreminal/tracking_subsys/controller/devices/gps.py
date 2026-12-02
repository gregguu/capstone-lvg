import time
import serial
import pynmea2
from controller.model import Sensor

"""
============================================================
RETerminal GPS (Air530Z) SETUP NOTES (SERIAL DEVICE)
============================================================

Hardware Context:
- Device: Seeed Studio Air530Z GPS module
- Platform: reTerminal (Raspberry Pi CM4)
- Connection: Grove Base Hat (UART port)
- Interface: /dev/serial0 (recommended) or /dev/ttyAMA0

------------------------------------------------------------
CRITICAL SYSTEM CONFIGURATION
------------------------------------------------------------

1. Enable UART (required)
   - sudo raspi-config → Interface Options → Serial Port
   - Disable login shell over serial
   - Enable hardware serial

2. /boot/firmware/config.txt must include:
   enable_uart=1
   dtoverlay=disable-bt   (prevents Bluetooth from stealing ttyAMA0)

3. /boot/firmware/cmdline.txt must NOT include:
   console=serial0,115200
   console=ttyAMA0,115200
   (these enable serial login shell and break GPS access and are possibly leftovers from the raspi-config disable login shell cleanup)

------------------------------------------------------------
PERMISSIONS (COMMON FAILURE POINT)
------------------------------------------------------------

Serial devices are restricted by Linux permissions.

Check:
    ls -l /dev/ttyAMA0

Correct state:
    crw-rw---- 1 root dialout /dev/ttyAMA0 (on the dialout group)

Fix if needed:
    sudo usermod -aG dialout <user>
    sudo reboot

OR use more stable device:
    /dev/serial0 (preferred over ttyAMA0)

------------------------------------------------------------
SYSTEM SERVICES THAT CAN BREAK GPS
------------------------------------------------------------

These services may hijack or reset UART permissions:

Disable if active:
    sudo systemctl disable serial-getty@ttyAMA0.service
    sudo systemctl disable serial-getty@serial0.service

If persistent issues occur, MASK instead of disable:
    sudo systemctl mask serial-getty@ttyAMA0.service

------------------------------------------------------------
HARDWARE BEHAVIOR NOTES
------------------------------------------------------------

- GPS outputs continuous NMEA sentences:
    $GNGGA, $GNRMC, $GPGSV, etc.

- First GPS fix may take 30–120 seconds.

- Indoor operation may result in no fix.

- Valid fix indicator:
    GGA field "gps_qual":
        0 = no fix
        1 = GPS fix (valid)

------------------------------------------------------------
CODE DESIGN DECISIONS
------------------------------------------------------------

- Use pynmea2 instead of manual parsing for reliability:
    uv sync --extra hardware (inlcudes the pyserial and pynmea2 hardware packages)

- Accept both $GPGGA and $GNGGA (multi-GNSS systems)

Recommended architecture:
    Single GPS reader → returns (lat, lon) tuple

------------------------------------------------------------
KNOWN PITFALLS OBSERVED
------------------------------------------------------------

- /dev/ttyAMA0 may reset permissions due to system services
- Using sudo bypasses venv → missing dependencies (pynmea2 error)
- serial-getty often re-enables itself unless masked
- Bluetooth may occupy ttyAMA0 unless disabled

============================================================
"""

class GPSBase(Sensor):
    def __init__(self, port="/dev/ttyAMA0", baudrate=9600):
        self.serial = serial.Serial(port, baudrate, timeout=1)
        super().__init__(self.serial)

    def _readline(self):
        return self.serial.readline().decode("ascii", errors="ignore").strip()
    
    def _read_raw(self):
        """Returns (lat, lon) using pynmea2"""
        start = time.time()

        while time.time() - start < 5:
            line = self._readline()

            if not line.startswith("$"):
                continue

            try:
                msg = pynmea2.parse(line)
            except pynmea2.ParseError:
                continue

            # Use GGA (fix data)
            if isinstance(msg, pynmea2.types.talker.GGA):
                if msg.gps_qual > 0:
                    return msg.latitude, msg.longitude

        return None, None

class LatitudeSensor(GPSBase):
    UNIT = "°"

    def read_sensor(self) -> str:
        lat, _ = self._read_raw()
        if lat is None:
            return "No Fix"
        return f"{lat:.6f}"


class LongitudeSensor(GPSBase):
    UNIT = "°"

    def read_sensor(self) -> str:
        _, lon = self._read_raw()
        if lon is None:
            return "No Fix"
        return f"{lon:.6f}"

class GPS(GPSBase):
    UNIT ="°"

    def read_sensor(self):
        lat, lon = self._read_raw()

        if lat is None or lon is None:
            return {
                "latitude": None,
                "longitude": None,
                "fix": False,
                "unit": self.UNIT,
            }

        return {
            "latitude": round(lat, 6),
            "longitude": round(lon, 6),
            "fix": True,
            "unit": self.UNIT,
        }

if __name__ == "__main__":
    # lat_sensor = LatitudeSensor()
    # lon_sensor = LongitudeSensor()
    gps = GPS()

    try:
        while True:
            # lat = lat_sensor.read_sensor()
            # lon = lon_sensor.read_sensor()

            data = gps.read_sensor()

            if not data["fix"]:
                print("No GPS fix")
            else:
                print(f"Latitude: {data['latitude']}{data['unit']}")
                print(f"Longitude: {data['longitude']}{data['unit']}")
                print("---------------------------")

                time.sleep(2)

    except KeyboardInterrupt:
        print("\nStopping GPS read.")

    # Direct Serial Test
    # ser = serial.Serial("/dev/ttyAMA0", 9600, timeout=1)

    # while True:
    #     print(ser.readline())