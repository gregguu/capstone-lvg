<!-- README HEADER -->

<br />
<div align="center">
  <h3 align="center">Winter 2025 6A6/6P3 Final Project Repository</h3>
</div>

# JAC-CS Capstone Project Winter 2026 for **LVG Терминал**

---

# Tracking Subsystem

## Setup Instructions

### Overview

The Tracking Subsystem is responsible for collecting and transmitting:

- GPS telemetry
- Accelerometer telemetry
- Environmental telemetry

Telemetry is transmitted from the embedded IoT device to Azure Web PubSub and consumed by the React Native frontend application in real-time.

---

### Hardware Components

| Component                 | Purpose                          | Protocol          |
| ------------------------- | -------------------------------- | ----------------- |
| Raspberry Pi / reTerminal | Main IoT controller              | GPIO / USB / UART |
| GPS Module                | GPS positioning and coordinates  | UART              |
| Accelerometer / IMU       | Motion and acceleration tracking | I2C               |
| Environmental Sensor      | Temperature and humidity sensing | I2C               |
| LTE/WiFi Module           | Internet connectivity            | USB / PCIe / WiFi |

---

### Device Wiring

#### GPS Module

(UART port on the Grove Base Hat)

- TX → Raspberry Pi RX
- RX → Raspberry Pi TX
- VCC → 3.3V / 5V
- GND → Ground

#### Accelerometer / IMU

(GPIOs 18, 19, which is formatted to be an I2C bus #5)

- SDA → SDA pin
- SCL → SCL pin
- VCC → 3.3V
- GND → Ground

#### To setup the I2C bus, you must add this line to `/boot/firmware/config.txt`:

```
dtoverlay=i2c-gpio,bus=5,i2c_gpio_delay_us=1,i2c_gpio_sda=19,i2c_gpio_scl=18
```

#### Environmental Sensor

(GPIOs 26, 27, which is formatted to be an I2C bus #4)

- SDA → SDA pin
- SCL → SCL pin
- VCC → 3.3V
- GND → Ground

#### To setup the I2C bus, you must add this line to `/boot/firmware/config.txt`:

```
dtoverlay=i2c-gpio,bus=4,i2c_gpio_delay_us=1,i2c_gpio_sda=27,i2c_gpio_scl=26
```

---

### IoT Device Setup

#### Enable Required Interfaces

Run:

```bash
sudo raspi-config
```

Enable:

- I2C
- Serial Port / UART
- SSH
- SPI (if required)

Reboot afterward:

```bash
sudo reboot
```

---

### Clone Repository

```bash
git clone https://github.com/jac-cs-capstone-w26/capstone-lvg.git
cd capstone-lvg
```

---

### Install Dependencies

#### System Dependencies

- uv must be installed for package management on the python backend
- bun must be installed for running the frontend application and dashboard
- node is a requirement for running the orientation-3d mini app which uses vite

---

### Python Dependencies

tracking subsystem dependencies installation (only usable on a linux machine)

```bash
uv sync --extra hardware
```

base dependencies:

- fastapi
- uvicorn
- pydantic
- python-dotenv
- azure-iot-devices

hardware dependencies:

- gpiozero
- smbus2
- rpi-gpio
- lgpio
- seeed-grove.py @ git+https://github.com/Seeed-Studio/grove.py
- pyserial
- pynmea2

---

### Environment Variables

Create a `.env` file inside `./capstone-lvg/retreminal/tracking_subsys`.

Example:

```env
IOTHUB_DEVICE_CONNECTION_STRING=<DEVICE_CONNECTION_STRING>
IOTHUB_DEVICE_SECURITY_TYPE="connectionString"
```

Create a `.env` file inside `./capstone-lvg/device-simulators/device-simulator-LEONMOGILNY`.

```env
DEVICE_CONNECTION_STRING=<DEVICE_CONNECTION_STRING>
TELEMETRY_INTERVAL=30000
```

---

### Azure Setup

The Tracking subsystem requires:

- Azure Web PubSub
- Azure Function App
- Azure Storage Account

#### The Azure functions have already been unified, published and the required environment variables have been deployed

---

### Running the Tracking Subsystem

Start the backend (it runs the fastapi endpoints alongside the azure client to ping the IoT hub):

```bash
uv run fastapi run
```

Expected behavior:

- Sensor initialization logs appear
- GPS fix status becomes active
- Telemetry begins publishing to Azure

---

### Frontend Connection

The React Native frontend automatically subscribes to telemetry from:

- `tracking-device`

Telemetry is streamed live through:

- Azure Web PubSub
- SignalR websocket service

---

### Autostart / Quickstart Setup

Currently, to quickly start-up the backend on the reTerminal:

- navigate to `./capstone-lvg/retreminal/tracking_subsys/scripts`
- run the app by running the `./start-tracking.sh`
- it will generate a logs folder and output the console output for each component in a respective file
- it will generate a file to track the pids of each process
- to stop the app, simply running `./stop-tracking.sh` in the scripts folder will kill each process

---

## Usage Instructions

### Starting the Device

1. Power the IoT device
2. Ensure internet connectivity
3. Verify GPS module connection
4. Launch telemetry service via the above instructions in **Autostart / Quickstart Steup**

---

### Verifying Telemetry

Expected telemetry includes:

- GPS coordinates
- Accelerometer values
- Temperature and humidity
- Timestamped telemetry packets

---

### Frontend Usage

1. Start the frontend application
2. Navigate to the Tracking screen
3. Verify:
   - Live map updates
   - Accelerometer visualization
   - Telemetry status indicators
   - Connection state

---

### Troubleshooting

#### No GPS Fix

- Ensure antenna visibility outdoors
- Verify UART is enabled
- Check serial port configuration

#### No Telemetry Received

- Verify Azure connection string
- Confirm internet access
- Check WebSocket connection logs

#### Duplicate / Stuttering Telemetry

Potential causes:

- Multiple active websocket listeners
- Duplicate SignalR subscriptions
- Reconnection loops

Ensure:

- Only one websocket connection exists per subsystem
- Old listeners are properly cleaned up
- Duplicate packets are filtered by timestamp

---

## Protocol Types

| Device                           | Protocol            |
| -------------------------------- | ------------------- |
| GPS Module                       | UART                |
| Accelerometer / IMU              | I2C                 |
| Environmental Sensor             | I2C                 |
| Azure Web PubSub                 | WebSocket           |
| Frontend ↔ Backend Communication | SignalR / WebSocket |
| Raspberry Pi Peripherals         | GPIO                |

---

## Datasheets

| Device               | Datasheet                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------ |
| GPS Module           | [Air530Z](https://c.vue2.cn/attachment/20240513161130320_Air530Z-BD_Positioning_Module_User_Manual_V1.0.pdf) |
| Accelerometer / IMU  | [LIS3DHTR](https://www.st.com/resource/en/datasheet/lis3dh.pdf)                                              |
| Environmental Sensor | [AHT20](https://www.aosong.com/userfiles/files/media/Data%20Sheet%20AHT20.pdf)                               |

---

## Known Issues / Limitations

- GPS accuracy depends on outdoor signal quality
- Initial GPS fix may require several minutes
- WebSocket reconnection may replay stale telemetry packets
- Sensor noise may affect accelerometer readings
- Telemetry frequency may require throttling on low-end devices
- Internet connectivity is required for cloud telemetry streaming
- Azure free-tier limits may affect scalability

- Due to the nature of the accelerometer (3-axes: X, Y, Z) the physical device cannot calculate full orientation and motion, thus it give an oscillating effect when the sensor is flipped

---

# Plant Growth Subsystem

## Hardware setup

To properly set up the AHT20 sensor and the relay devices (fan and pump), see https://docs.google.com/document/d/1KQtT8Uj5ExVKaLA7Ey5N58Vd93QWsowbqu-CDyIw36s/edit?tab=t.0#heading=h.uk0mchuxyo2w
![Wiring top side](images/grove-base-hat-raspberry-pi-3.png)

For relays, the device ground connects to one of the ground sockets (blue), and red is connected though the relay.
![Wiring bottom side](images/grove-base-hat-raspberry-pi-1.png)

For more information, see the documentation folder in retreminal/plantgrowth_subsys

## Controller setup

For the reterminal, run the command `uv sync` (make sure to have `uv` installed. If not, run `curl -LsSf https://astral.sh/uv/install.sh | sh`)

Create an `.env` with the following values:

- IOTHUB_DEVICE_CONNECTION_STRING: You can get the connection string from the Hub -> Devices -> Plant Growth device -> Primary connection string

Run the app with `sudo .venv/bin/fastapi run`

## Simulator setup

Don't forget to install `bun` (`curl -fsSL https://bun.com/install | bash`)

Run `bun install`

Create an `.env` with the following values:

- IOTHUB_DEVICE_CONNECTION_STRING: You can get the connection string from the Hub -> Devices -> Plant Growth device -> Primary connection string
- TELEMETRY_INTERVAL: Whatever time you want, in milliseconds. I recommend 30000 (30 seconds)

Run the simulator with `bun run start`

---

# Security Subsystem

## Setup Instructions

### Overview

The Security Subsystem is responsible for controlling and reporting:

- Door lock state (servo motor)
- Motion detection events (PIR sensor)
- Fingerprint authentication (enrollment, matching)
- Auto-unlock on successful fingerprint match (5-second window)

Telemetry is transmitted from the embedded IoT device to Azure IoT Hub and consumed by the React Native frontend application in real-time. The subsystem also accepts direct method calls from the cloud to remotely lock/unlock, enroll fingerprints, and simulate scans.

---

### Hardware Components

| Component                      | Purpose                       | Protocol            |
| ------------------------------ | ----------------------------- | ------------------- |
| Raspberry Pi / reTerminal      | Main IoT controller           | GPIO / UART         |
| Servo motor (SG90 or similar)  | Physical door lock actuator   | PWM (GPIO 12)       |
| PIR motion sensor (HC-SR501)   | Detects motion near the door  | GPIO 16             |
| R503 / R307 fingerprint sensor | Capacitive fingerprint reader | UART (`/dev/ttyS0`) |

---

### Device Wiring

All sensors connect through the Grove breakout board on the reTerminal.

#### Servo motor

(PWM port on the Grove breakout — GPIO 12)

- Signal (orange/yellow) → GPIO 12 (PWM port)
- VCC (red) → 5V
- GND (brown/black) → Ground

#### PIR motion sensor

(D16 port on the Grove breakout — GPIO 16)

- OUT (yellow) → GPIO 16
- VCC (red) → 3.3V (Grove port)
- GND (black) → Ground

#### Fingerprint sensor

(UART port on the Grove breakout — `/dev/ttyS0`)

- TX → Raspberry Pi RX (GPIO 15)
- RX → Raspberry Pi TX (GPIO 14)
- VCC → 3.3V or 5V (depending on sensor model)
- GND → Ground

---

### IoT Device Setup

#### Enable Required Interfaces

Run:

```bash
sudo raspi-config
```

Enable:

- Serial Port / UART (login shell over serial: **No**, serial port hardware: **Yes**)
- SSH

Reboot afterward:

```bash
sudo reboot
```

#### User Groups

The user running the service must be in the `dialout`, `gpio`, and `spi` groups:

```bash
sudo usermod -aG dialout,gpio,spi $USER
sudo reboot
```

Verify with:

```bash
groups
```

---

### Clone Repository

```bash
git clone https://github.com/jac-cs-capstone-w26/capstone-lvg.git
cd capstone-lvg
```

---

### Install Dependencies

#### System Dependencies

- `uv` must be installed for package management on the python backend

#### Python Dependencies

Security subsystem dependencies installation (only usable on a linux machine with the hardware connected):

```bash
cd retreminal/security_subsys/controller
uv sync
```

base dependencies:

- fastapi
- uvicorn
- pydantic
- python-dotenv
- azure-iot-device

hardware dependencies:

- gpiozero
- pyserial
- adafruit-circuitpython-fingerprint
- rpi-gpio

---

### Environment Variables

Create a `.env` file inside `./capstone-lvg/retreminal/security_subsys/controller`.

Example:

```env
IOTHUB_DEVICE_CONNECTION_STRING="HostName=<hub>.azure-devices.net;DeviceId=security-device;SharedAccessKey=<key>"
TELEMETRY_INTERVAL_SEC=30
```

The double quotes are required — the `;` characters in the connection string break parsing otherwise.

Create a `.env` file inside `./capstone-lvg/device-simulators/device-simulator-greg`.

```env
DEVICE_CONNECTION_STRING=<DEVICE_CONNECTION_STRING>
TELEMETRY_INTERVAL=30000
```

---

### Azure Setup

The Security subsystem requires:

- Azure IoT Hub (shared with the other subsystems)
- A device identity called `security-device` registered in the IoT Hub
- Azure Function App (shared, unified)

#### The Azure functions have already been unified, published and the required environment variables have been deployed.

---

### Running the Security Subsystem

Start the backend (it runs the fastapi endpoints alongside the azure client to talk to IoT Hub):

```bash
cd retreminal/security_subsys/controller
uv run fastapi run app.py
```

Expected behavior:

- `👁️  Fingerprint polling loop started`
- `👁️  PIR motion callbacks registered`
- `🔌 Connecting to Azure IoT Hub...`
- `✅ Connected to IoT Hub`
- `🔓 Auto-relock after fingerprint match: 5s`
- `📤 Sent (startup): door=True, motion=False, enrolled=N`

Then telemetry ticks every 30 seconds, plus immediate pushes on every event (motion, fingerprint, lock/unlock).

---

### Frontend Connection

The React Native frontend automatically subscribes to telemetry from:

- `security-device`

Telemetry is streamed live through:

- Azure IoT Hub
- Azure Web PubSub
- SignalR websocket service

---

### Autostart / Quickstart Setup

The reTerminal runs the security backend as a systemd service so it auto-starts on boot.

Create `/etc/systemd/system/security-backend.service`:

```ini
[Unit]
Description=Security Subsystem Backend (FastAPI + Azure IoT)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=gregguu
WorkingDirectory=/home/gregguu/capstone-lvg/retreminal/security_subsys/controller
ExecStart=/home/gregguu/.local/bin/uv run uvicorn app:app --host 0.0.0.0 --port 8000
Environment=PYTHONUNBUFFERED=1
Restart=on-failure
RestartSec=10
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable security-backend
sudo systemctl start security-backend
sudo systemctl status security-backend
```

View live logs:

```bash
journalctl -u security-backend -f
```

To stop / restart:

```bash
sudo systemctl stop security-backend
sudo systemctl restart security-backend
```

---

### Simulator setup

For testing without the physical hardware. Don't forget to install `bun` (`curl -fsSL https://bun.com/install | bash`).

```bash
cd device-simulators/device-simulator-greg
bun install
```

Configure `.env` (see Environment Variables above), then:

```bash
bun run start
```

The simulator supports the same direct methods as the reTerminal and includes keyboard shortcuts (`f` for fingerprint match, `n` for no-match, `m` for motion, `l` for lock toggle, `q` to quit).

**Important:** do not run the simulator and the reTerminal at the same time — both authenticate as `security-device` and will fight each other for the IoT Hub connection.

---

## Usage Instructions

### Starting the Device

1. Power the reTerminal
2. Ensure internet connectivity
3. Verify the systemd service is running: `sudo systemctl status security-backend`
4. The service auto-starts on boot — no manual launch needed once installed

---

### Verifying Telemetry

Expected telemetry includes:

- `doorLocked` (boolean) — current servo state
- `motionDetected` (boolean) — current PIR state
- `lastFingerprint` (object) — most recent scan result with matched, id, confidence
- `enrolledIds` (array) — currently enrolled fingerprint IDs (1-127)
- `enrollment` (object) — multi-step enrollment progress

---

### Direct Method API

The subsystem accepts the following direct method calls from IoT Hub:

| Method                | Payload                                           | Description                       |
| --------------------- | ------------------------------------------------- | --------------------------------- |
| `LockDoor`            | `{}`                                              | Lock the door                     |
| `UnlockDoor`          | `{}`                                              | Unlock the door                   |
| `EnrollFingerprint`   | `{"fingerId": 1-127}`                             | Start fingerprint enrollment      |
| `DeleteFingerprint`   | `{"fingerId": N}`                                 | Remove an enrolled fingerprint    |
| `CancelEnrollment`    | `{}`                                              | Abort an in-progress enrollment   |
| `SimulateFingerprint` | `{"matched": true/false}`                         | Fake a fingerprint scan for demos |
| `is_online`           | `{}`                                              | Health check                      |
| `control_actuator`    | `{"actuator": "servo", "state": "lock"/"unlock"}` | Generic actuator control          |

Invoke from the command line with Azure CLI:

```bash
az iot hub invoke-device-method \
  --hub-name capstone-lvg-iot-hub \
  --device-id security-device \
  --method-name LockDoor
```

---

### Frontend Usage

1. Start the frontend application
2. Navigate to the Security tab
3. Verify:
   - Door state indicator (locked / unlocked)
   - Motion event feed
   - Enrolled fingerprint list
   - Lock / Unlock controls
   - Enrollment flow
   - Connection state

---

### Troubleshooting

#### "Not authorized" connecting to IoT Hub

The shared access key has likely been rotated. Pull the new one from the Azure Portal (IoT Hub → Devices → `security-device` → Primary Connection String), update `.env`, and restart the service.

#### Service won't start

Check `sudo systemctl status security-backend`. Common causes:

- Missing `.env` file or wrong path
- Connection string not wrapped in double quotes
- Wrong `WorkingDirectory` in the unit file
- Dependencies not installed (`uv sync` not run)

#### Fingerprint sensor not responding

Check that UART is enabled and the user is in the `dialout` group:

```bash
ls -l /dev/ttyS0
groups
```

#### PIR not detecting motion

PIR sensors need 30-60 seconds of warm-up after power-on. Wait, then test. Also verify the Grove cable is on the `D16` port (matches `MotionSensor(16)` in `app.py`). For full diagnostic steps see `retreminal/security_subsys/README.md`.

#### Two devices fighting over the same identity

If telemetry is jumping between different shapes, a second client (typically the laptop simulator) is also connected as `security-device`. Stop the simulator, or rotate the device key in the Azure Portal to invalidate the rogue client.

---

## Protocol Types

| Device                           | Protocol            |
| -------------------------------- | ------------------- |
| Servo motor                      | PWM                 |
| PIR motion sensor                | GPIO                |
| Fingerprint sensor               | UART                |
| Azure IoT Hub                    | MQTT                |
| Azure Web PubSub                 | WebSocket           |
| Frontend ↔ Backend Communication | SignalR / WebSocket |

---

## Datasheets

| Device             | Datasheet                                                                                                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Servo (SG90)       | [SG90 Servo](http://www.ee.ic.ac.uk/pcheung/teaching/DE1_EE/stores/sg90_datasheet.pdf)                                 |
| PIR motion sensor  | [HC-SR501](https://www.mpja.com/download/31227sc.pdf)                                                                  |
| Fingerprint sensor | [R503](https://cdn-shop.adafruit.com/product-files/4690/4690_R503.pdf) / [R307](https://www.adafruit.com/product/4651) |

---

## Known Issues / Limitations

- PIR sensors require 30-60 seconds of warm-up after power-on before reliable detection
- Software PWM on the servo introduces minor jitter (negligible for door lock use case, install `pigpio` for hardware PWM if needed)
- Fingerprint sensor stores up to 127 templates in onboard flash memory
- Auto-unlock window is fixed at 5 seconds (configurable via `AUTO_RELOCK_SECONDS` in `app.py`)
- The continuous fingerprint polling loop competes with manual enrollment — enrollment temporarily pauses the polling loop and resumes after
- Only one client (simulator OR reTerminal) can be connected as `security-device` at a time; running both causes IoT Hub to alternate connections

---

# Azure setup

## Setting up the services and all that

- Create an IOT Hub and 3 devices in it: one for plant growth, one for tracking and one for security (Devices -> Add device).
- Create a Web PubSub service

Write down the following stuff

- Event hub-compatible endpoint (iot hub -> built in endpoints)
- Service connection string (iot hub -> shared access policies -> service policy -> primary connection string)
- Web PubSub connection string (web pubsub -> keys -> primary connection string)
- The primary connection strings for all 3 devices (iot hub -> Devices -> for each device, primary connection string)

## Setting up the azure function

Go to Azure -> Subscriptions -> Your subscription -> Resource providers and make sure to register the following:

- Microsoft.Web
- Microsoft.Resources
- Microsoft.Storage
- Microsoft.Insights
- Microsoft.OperationalInsights

Open the azure-functions/azure-function-unified in a COMPLETELY SEPARATE VISUAL STUDIO CODE WINDOW
Make sure to install azure functions extension
Go to the top bar  
![The VS Code command bar](images/vscode-azure-command.png)  
Type `>`  
Type Sign in and press the azure option  
![Azure: Sign In in the command list](images/vscode-azure-sign-in.png)  
After that, type in Azure Functions and select the deploy to app option  
![Azure Functions: Deploy to Function App in the command list](images/vscode-azure-deploy.png)  
Create an app if prompted, select "Code", "Node 22" and "Secrets"
Go to Azure Functions when it's done deploying and check if it's there

Go to your Azure function -> Environment Variables and add the following:

- EVENT_HUB_CONNECTION_STRING: compatible end point thing
- EVENT_HUB_CONSUMER_GROUP: `$Default`
- IOT_HUB_SERVICE_CONNECTION_STRING
- WEB_PUBSUB_CONNECTION_STRING

Copy and save the function app address (https://your-app.azurewebsites.net)

---

# Frontend Application

Go to the `app` folder and run `bun install` (assuming you have bun installed. If not, run `curl -fsSL https://bun.com/install | bash`)

Create an `.env` with the following values:

- EXPO_PUBLIC_API_URL: Your azure function URL (https://your-app.azurewebsites.net)

Run the app with `bun run start` or `bun run start --tunnel` if you want to run it on a phone that's connected to a separate network.
