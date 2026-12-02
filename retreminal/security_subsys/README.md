# Subsystem — Access Control

Security subsystem for the reTerminal. Controls a door lock via fingerprint authentication, monitors motion, and manages access.

## Devices

### 1. Adafruit Optical Fingerprint Sensor

Biometric sensor that captures and matches fingerprints. Stores up to 162 templates in onboard flash memory.

**Datasheet:** https://cdn-learn.adafruit.com/downloads/pdf/adafruit-optical-fingerprint-sensor.pdf  
**Product page:** https://www.adafruit.com/product/751

**Specs:**

- Supply voltage: 3.6 – 6.0V
- Interface: TTL Serial at 57600 baud
- Storage: 162 fingerprint templates
- False acceptance rate: <0.001% at security level 3

**Wiring (UART socket on Base Hat):**
| Sensor Wire | Base Hat UART Pin |
|-------------|-------------------|
| Red | 3V3 |
| Black | GND |
| White | RX (GPIO 23) |
| Green | TX (GPIO 22) |

**How to run:**

```bash
uv run python fingerprint.py
```

Choose `1` to enroll a new fingerprint (place finger twice when prompted), or `2` to scan and match.

Expected result:

- Enrollment: `Fingerprint enrolled at ID 1!`
- Match: `Match found! ID: 1, Confidence: 200`
- No match: `No match found`

---

### 2. Grove Adjustable PIR Motion Sensor (Seeed 101020617)

Passive infrared sensor that detects human movement up to 3 meters. Sensitivity and hold time are adjustable via two potentiometers on the board.

**Datasheet:** https://www.mouser.com/datasheet/2/744/Seeed_101020020-1217525.pdf  
**Product page:** https://wiki.seeedstudio.com/Grove-Adjustable_PIR_Motion_Sensor/

**Specs:**

- Operating voltage: 3.3V / 5V
- Detection distance: 0 – 3 meters
- Viewing angle: 80° horizontal / 55° vertical
- Output: Digital HIGH when motion detected

**Wiring:**
Plug Grove cable into socket **D16** on the Base Hat (GPIO 16).

**How to run:**

```bash
uv run python pir.py
```

Expected result: prints `Motion detected` when movement is in range, `No motion` otherwise.

**Sensitivity adjustment:** Turn the potentiometer on the back of the sensor counter-clockwise to reduce sensitivity if it triggers too easily.

---

### 3. DMS-MG90 Servo Motor (180°)

Metal gear micro servo used to physically lock and unlock the door mechanism.

**Datasheet:** https://www.electronicoscaldas.com/datasheet/MG90S_Tower-Pro.pdf  
**Product page:** https://www.dfrobot.com/product-1338.html

**Specs:**

- Operating voltage: 4.8 – 6V
- Stall torque: 1.8 kg/cm at 4.8V
- Rotation: 180°
- Interface: PWM signal

**Wiring:**
| Servo Wire | Base Hat Pin |
|--------------|------------------|
| Brown/Black | GND |
| Red | 5V (underside header pin 2) |
| Orange | PWM socket (GPIO 12) |

**How to run:**

```bash
uv run python servo.py
```

Expected result: servo moves to locked position, waits 2 seconds, moves to unlocked, waits, moves back to locked.

---

## Backend API

Run the FastAPI backend:

```bash
cd controller
uv run fastapi run app.py --host 0.0.0.0
```

Access the API docs at `http://<reterminal-ip>:8000/docs`

### Endpoints

| Method | Endpoint                     | Description                              |
| ------ | ---------------------------- | ---------------------------------------- |
| GET    | `/read/fingerprint`          | Scan and return fingerprint match result |
| GET    | `/read/motion`               | Return current motion sensor state       |
| PUT    | `/control/servo`             | Control door lock (`lock` or `unlock`)   |
| GET    | `/fingerprint/scanning`      | Check if scanner is enabled              |
| PUT    | `/fingerprint/scanning`      | Enable/disable scanner (`on` or `off`)   |
| POST   | `/fingerprint/enroll`        | Start background enrollment for given ID |
| GET    | `/fingerprint/enroll/status` | Poll enrollment progress                 |
| DELETE | `/fingerprint/enroll/{id}`   | Delete enrolled fingerprint by ID        |

---

## Dashboard

Run the dashboard:

```bash
cd dashboard
bun install  # first time only
bun run dev
```

Open browser on reTerminal at `http://localhost:5173`.

Features:

- Fingerprint scanner toggle (on/off)
- Scan button with live result
- Enroll new fingerprint by ID
- Delete fingerprint by ID
- Live motion sensor status (updates every 1s, holds for 3s)
- Door lock/unlock buttons

---

## Standalone Security System

Run the integrated security system (fingerprint auto-unlocks door, motion always monitored):

```bash
uv run python main.py
```

- Fingerprint sensor scans continuously
- Authorized scan → door unlocks for 3 seconds, then relocks
- After authorized scan → motion sensor pauses for 60 seconds
- Press `e` + Enter at any time to enroll a new fingerprint without stopping the system

---

## Dependencies

Install all Python dependencies:

```bash
uv add "fastapi[standard]" adafruit-circuitpython-fingerprint pyserial gpiozero RPi.GPIO smbus2
```

Install dashboard dependencies:

```bash
cd dashboard
bun install
```
