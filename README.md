# LVG Терминал: portable hydroponics box

A smart hydroponics box that looks after its plants, knows where it is, and locks itself. A Raspberry Pi based reTerminal runs the sensors and motors, Azure moves the data, and a React Native app lets you watch and control everything from your phone.

This was our capstone project at John Abbott College (Computer Science, winter 2026), built by a team of three: **Leon Mogilny**, **Gregory Guzman** and **Vladyslav Ponomarchuk**. This is my copy of our team repo, shared with the team's OK.

## Why we built it

Plants in a closed box need the same things every day: water, light and the right temperature. Doing that by hand is easy to forget, and a box that moves around can also get lost or opened by the wrong person. We wanted one system that handles all three, so the owner only has to check an app.

It's aimed at people growing plants somewhere they can't check on all the time: a balcony, a classroom, a small shop or a box being moved between places. For us it was a full IoT build: real hardware, cloud messaging and a mobile app, split across three people.

## What it does

The box is split into three subsystems. Each one runs on the reTerminal and has its own sensors, controller and screen in the app.

| Subsystem | What it handles | Hardware |
| --- | --- | --- |
| Plant growth | Watering, the grow light and temperature, with thresholds you set in the app | Soil moisture sensor, temperature and humidity sensor, water pump, UV lamp, fan, heating coil |
| Tracking | Where the box is and whether it's moving or tipped over | GPS module, accelerometer, environment sensor |
| Security | Who can open the box, and whether someone is near it | Fingerprint sensor, PIR motion sensor, servo motor lock |

## How it works

```
reTerminal (Python controllers)
   │  telemetry                         ▲  commands (direct methods)
   ▼                                    │
Azure IoT Hub ──► Azure Functions ──► Azure Web PubSub ──► Expo app (phone)
                     ▲                                        │
                     └──────────── lock, unlock, enroll ──────┘
```

- Each subsystem's Python controller reads its sensors and sends telemetry to **Azure IoT Hub**.
- An **Azure Function** picks the messages up and pushes them to the app in real time through **Azure Web PubSub**.
- When you press a button in the app (unlock the door, enroll a fingerprint, change a threshold), the function calls a **direct method** on the device through IoT Hub.
- Each subsystem also has a small **FastAPI** backend and a local dashboard on the reTerminal, so it can be tested without the cloud.
- **Device simulators** send fake telemetry, so the app and functions can be built and tested without the hardware.

## My part: the security subsystem

I built the security subsystem: the motor lock, fingerprint access and motion detection.

- **Fingerprint access**: enroll and delete fingerprints, and scan continuously. A match unlocks the door for a few seconds, then it locks again.
- **Motor lock**: a servo that physically locks and unlocks the door, from a fingerprint match, the dashboard or the app.
- **Motion detection**: a PIR sensor reports movement near the box. It pauses for a minute after an authorized scan, so the owner doesn't set it off.
- **Remote control**: direct methods for `LockDoor`, `UnlockDoor`, `EnrollFingerprint`, `DeleteFingerprint` and a `SimulateFingerprint` for demos.

The code is in [`retreminal/security_subsys`](retreminal/security_subsys) (controller and dashboard) and [`device-simulators/device-simulator-greg`](device-simulators/device-simulator-greg) (simulator). The Security tab in the app is in [`app/app/(tabs)/device3`](app/app/(tabs)/device3).

## Built with

- **Device**: Python, FastAPI, gpiozero, Adafruit fingerprint library, uv
- **Cloud**: Azure IoT Hub, Azure Functions (TypeScript, Node 22), Azure Web PubSub
- **App**: React Native with Expo and Expo Router, TypeScript
- **Dashboards and simulators**: React with Vite, Electrobun and Expo, Three.js for the 3D orientation view, Bun, TypeScript

## Repository layout

```
retreminal/          code that runs on the reTerminal
├── plantgrowth_subsys/   controller (sensors, actuators) and dashboard
├── tracking_subsys/      controller, dashboard and a 3D orientation view
└── security_subsys/      controller and dashboard
azure-functions/     cloud functions (unified is the one we deploy)
device-simulators/   fake devices for testing without hardware
app/                 the Expo mobile app
docs/                setup guide, team contract and images
cheatsheet/          quick commands for the security setup
wiki.md              project plan: user stories, architecture, roadmap
```

## Running it

The full setup (wiring, Raspberry Pi config, Azure services, environment variables and running each part) is in the [setup guide](docs/setup.md). In short:

1. Wire the sensors to the Grove Base Hat and set up the I2C buses, as the guide shows for each subsystem.
2. Create an IoT Hub with one device per subsystem, plus a Web PubSub service, and deploy `azure-functions/azure-function-unified`.
3. Put the connection strings in a `.env` file for each controller or simulator. None are included in this repo.
4. Start a controller with `uv run`, or a simulator with `bun run start`.
5. In `app/`, set `EXPO_PUBLIC_API_URL` to your function app and run `bun run start`.

## Team

- Leon Mogilny
- Gregory Guzman ([@gregguu](https://github.com/gregguu)): security subsystem
- Vladyslav Ponomarchuk ([@ponomarchuk-vladyslav](https://github.com/ponomarchuk-vladyslav))

Released under the GPL-3.0 license, the same as our team repo.
