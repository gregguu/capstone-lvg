# Portable Hydroponics System Wiki

Welcome to the **Portable Hydroponics System** project wiki.

This project is a smart hydroponics platform designed to automate plant maintenance, monitor environmental conditions, track the system's location and status, and protect it with physical security controls.

> "Yeehaw partner, a good rancher checks the weather, the water, and the lock before sundown."

---

## Table of Contents

- [Project Overview](#project-overview)
- [Core Features](#core-features)
- [User Stories](#user-stories)
  - [Plant Maintenance Automation](#plant-maintenance-automation)
  - [Monitoring and Tracking](#monitoring-and-tracking)
  - [Security System](#security-system)
- [Acceptance Criteria](#acceptance-criteria)
- [System Architecture](#system-architecture)
- [Hardware Components](#hardware-components)
- [Software Components](#software-components)
- [FastAPI Endpoints](#fastapi-endpoints)
- [Dashboard Features](#dashboard-features)
- [Suggested Data Models](#suggested-data-models)
- [Development Roadmap](#development-roadmap)
- [Future Improvements](#future-improvements)

---

## Project Overview

The **Portable Hydroponics System** is designed to help users maintain plants inside a portable or enclosed hydroponic box.

The system focuses on three major areas:

1. **Automation**
   - Watering
   - Illumination
   - Temperature control

2. **Monitoring**
   - GPS location
   - Orientation tracking
   - Temperature, humidity, and water level monitoring

3. **Security**
   - Servo lock
   - Keypad/fingerprint authentication
   - Motion detection
   - LED alerts

The goal is to create a portable, secure, and intelligent system that can maintain plants with minimal manual intervention.

---

## Core Features

### Plant Care Automation

- Automated watering using a servo-controlled valve
- Automated UV lamp scheduling
- Automated temperature regulation using a fan or heating coil

### Monitoring and Tracking

- GPS location tracking
- Orientation / flip detection
- Air temperature monitoring
- Humidity monitoring
- Water level monitoring

### Security and Access Control

- Servo-powered physical lock
- Keypad authentication
- Fingerprint authentication
- Motion sensor intrusion detection
- LED alert system

### System Management

- FastAPI backend
- Real-time dashboard
- Manual control options
- Automated scheduling and threshold-based rules

---

## User Stories

## Plant Maintenance Automation

### Watering

As a user, I would like to automate my watering, using a servo to open/close a valve to toggle the water flow from a pipe connected to a faucet. While a manual open/close is sufficient, I prefer to automate it, providing a watering duration and interval.

### Illumination

As a user, I would like to automate the plant lighting, due to the plant being in a closed box and not having access to the sun, using a UV lamp. While a manual toggle is enough, an option to give start and end hours for the lamp being on is preferable.

### Temperature Control

As a user, I would like to automate the temperature control of the plant box, using either a fan or a heating coil. While toggling is enough, automatic toggling to keep the temperature above/below some point is preferable.

---

## Monitoring and Tracking

### GPS Tracking

As a user, I would like to be able to know the exact location of my portable hydroponic system, providing critical location information at all times.

### Orientation Tracking

As a user, I would like to be able to check the orientation of my hydroponics container to know if it was flipped.

### Environmental Tracking

As a user, I would like to be able to track key information about the plant's environment to be able to make proper and appropriate actions, such as checking the temperature and humidity in the air or the water level in the soil.

---

## Security System

As a hydroponics system owner, I want a security system that controls physical access via a servo lock with keypad/fingerprint authentication and detects unauthorized activity with a motion sensor and LED alert, so that my plants and equipment are protected from tampering or theft.

---

## Acceptance Criteria

### Watering

- The servo valve can be opened manually
- The servo valve can be closed manually
- The user can configure watering duration
- The user can configure watering interval
- The system automatically waters according to the configured schedule

### Illumination

- The UV lamp can be manually toggled on or off
- The user can configure a lamp start time
- The user can configure a lamp end time
- The system automatically turns the lamp on and off according to the schedule

### Temperature Control

- The fan can be manually toggled on or off
- The heating coil can be manually toggled on or off
- The user can configure minimum and maximum temperature thresholds
- The system turns on the fan if the temperature rises above the maximum threshold
- The system turns on the heating coil if the temperature falls below the minimum threshold

### Monitoring

- The system records current GPS coordinates
- The system records orientation data
- The system records temperature data
- The system records humidity data
- The system records water level data
- The dashboard displays the latest readings

### Security

- Servo lock can be locked/unlocked via keypad or fingerprint input
- Motion sensor triggers LED alert when unexpected movement is detected
- All access events, including successful and failed unlock attempts and motion detections, are logged with timestamps
- Dashboard displays real-time security status and event history
- FastAPI endpoints expose lock control

---

## System Architecture

The system can be broken into four major layers:

### 1. Hardware Layer

This layer contains the physical sensors and actuators:

- Servo motor for watering valve
- Servo motor for lock
- UV lamp
- Fan
- GPS module
- (unknown other device for orientation)
- Temperature and humidity sensor
- Water level sensor
- Motion sensor
- LED alert
- Fingerprint scanner

### 2. Controller Layer

This layer manages direct communication with the hardware:

- RETerminal

Responsibilities:

- Read sensor values
- Trigger actuators
- Run schedules
- Communicate with backend services

### 3. Backend Layer

The FastAPI backend is responsible for:

- Exposing control endpoints
- Managing schedules and automation rules
- Collecting and storing sensor data
- Feeding data to the dashboard

### 4. Dashboard Layer

The dashboard provides:

- Real-time device status
- Manual controls
- Sensor readings
- Security logs
- Schedule and threshold configuration

---

## Hardware Components

### Actuators

- **Servo Valve**: Controls water flow
- **Servo Lock**: Controls physical access to the box
- **UV Lamp**: Provides lighting for plant growth
- **Fan**: Cools the environment
- **LED Alert**: Visual security alert

### Sensors

- **Temperature Sensor**: Measures air temperature
- **Humidity Sensor**: Measures air humidity
- **Water Level Sensor**: Measures water level in the system
- **GPS Module**: Tracks system location
- **Orientation Sensor / IMU**: Detects tilt or flipping
- **Motion Sensor**: Detects movement around the box

### Input Devices

- **Fingerprint Scanner**: Biometric access

---

## Software Components

### Backend

The backend is built using **FastAPI**.

#### Main Responsibilities

- Device control
- Scheduling
- Automation rules
- Sensor data handling
- Dashboard API support

### Suggested Backend Modules

#### Watering Module

- Open valve
- Close valve
- Configure watering schedule
- Track watering state

#### Lighting Module

- Turn lamp on/off
- Configure lighting schedule
- Track lamp state

#### Temperature Module

- Turn fan on/off
- Configure thresholds
- Automatic control logic

#### Monitoring Module

- GPS updates
- Orientation updates
- Sensor reading updates
- Historical data access

#### Security Module

- Lock/unlock logic
- Fingerprint authentication
- Motion detection handling

#### Dashboard Module

- Aggregates system status
- Exposes live monitoring data

---

## FastAPI Endpoints

---

## Plant Growth Subsystem

### `GET /read/{sensor_id}`

Returns a reading from the specified sensor.

| ID  | Sensor      |
| --- | ----------- |
| `0` | Temperature |
| `1` | Moisture    |

Example response (temperature):

```json
{ "temperature": "24.3°C" }
```

Example response (moisture):

```json
{ "moisture": "512raw" }
```

---

### `POST /control/{actuator_id}`

Controls the specified actuator. Body: `{ "state": "1" }` to turn on, `{ "state": "0" }` to turn off.

| ID  | Actuator     |
| --- | ------------ |
| `0` | Heating Coil |
| `1` | Fan          |
| `2` | UV Lamp      |
| `3` | Water Pump   |

---

### `POST /config/{config_id}`

Configures automation thresholds and schedules. Body: `{ "configNum1": <value>, "configNum2": <value> }`

| ID  | Config                    | configNum1        | configNum2       |
| --- | ------------------------- | ----------------- | ---------------- |
| `0` | UV Lamp Schedule          | Start hour (HHMM) | End hour (HHMM)  |
| `1` | Temperature Thresholds    | Max temp (°C)     | Min temp (°C)    |
| `2` | Moisture Thresholds       | Max moisture (%)  | Min moisture (%) |
| `3` | Calibrate Moisture Sensor | _(TBD)_           | _(TBD)_          |

Example — set lamp on from 8am to 8pm:

```json
{ "configNum1": 800, "configNum2": 2000 }
```

### `GET /history/{sensor_id}` _(to implement)_

Returns historical readings for the specified sensor.

| ID  | Sensor      |
| --- | ----------- |
| `0` | Temperature |
| `1` | Moisture    |

Example response:

```json
{
  "sensor_id": "0",
  "history": [
    { "timestamp": "2026-04-28T10:00:00", "value": "23.1°C" },
    { "timestamp": "2026-04-28T10:01:00", "value": "23.4°C" }
  ]
}
```

> **Note:** Additional history endpoints (e.g. actuator state logs, automation trigger logs) may be added in future milestones.

---

## Tracking Subsystem

### `GET /read/{sensor_id}`

Returns a reading from the specified sensor.

| ID  | Sensor                      | Unit    |
| --- | --------------------------- | ------- |
| `0` | Temperature                 | °C      |
| `1` | Humidity                    | %       |
| `2` | GPS (latitude, longitude)   | degrees |
| `3` | Accelerometer (orientation) | m/s²    |

Example response:

```json
{ "sensor": "0", "value": "24.3", "unit": "°C" }
```

---

### `PUT /control/{actuator_id}`

Controls the specified actuator. Body: `{ "state": "<value>" }`

| ID  | Actuator |
| --- | -------- |
| `0` | LED      |
| `1` | Fan      |

Example response:

```json
{ "actuator": "0", "result": "on" }
```

### `GET /history/{sensor_id}` _(to implement)_

Returns historical readings for the specified sensor.

| ID  | Sensor                      |
| --- | --------------------------- |
| `0` | Temperature                 |
| `1` | Humidity                    |
| `2` | GPS location                |
| `3` | Accelerometer / orientation |

Example response:

```json
{
  "sensor": "2",
  "history": [
    {
      "timestamp": "2026-04-28T10:00:00",
      "value": { "lat": 45.4215, "lon": -75.6972 }
    },
    {
      "timestamp": "2026-04-28T10:01:00",
      "value": { "lat": 45.4216, "lon": -75.6971 }
    }
  ]
}
```

> **Note:** Additional history endpoints (e.g. actuator control logs, flip/tamper event history) may be added in future milestones.

---

## Security Subsystem

### `GET /read/{sensor_id}`

Returns a reading from the specified sensor.

| ID            | Sensor                                                             |
| ------------- | ------------------------------------------------------------------ |
| `fingerprint` | Fingerprint scanner — returns match result or `"Scanner disabled"` |
| `motion`      | PIR motion sensor — returns `"Motion detected"` or `"No motion"`   |

Example response:

```json
{ "sensor_id": "motion", "reading": "Motion detected" }
```

---

### `PUT /control/{actuator_id}`

Controls the specified actuator. Body: `{ "state": "<value>" }`

| ID      | Actuator        | States                |
| ------- | --------------- | --------------------- |
| `servo` | Door lock servo | `"lock"` / `"unlock"` |

Example response:

```json
{ "actuator_id": "servo", "state": "locked" }
```

---

### `GET /fingerprint/scanning`

Returns whether the fingerprint scanner is currently enabled.

```json
{ "scanning": true }
```

---

### `PUT /fingerprint/scanning`

Enables or disables the fingerprint scanner. Body: `{ "state": "on" }` or `{ "state": "off" }`

```json
{ "scanning": true }
```

---

### `POST /fingerprint/enroll`

Starts background enrollment for a new fingerprint at the given ID. Body: `{ "finger_id": 1 }`

Returns immediately — poll `/fingerprint/enroll/status` for progress.

```json
{ "status": "started", "finger_id": 1 }
```

---

### `GET /fingerprint/enroll/status`

Returns current enrollment progress.

```json
{ "status": "running", "message": "Place finger on sensor..." }
```

Possible status values: `idle`, `running`, `success`, `failed`

---

### `DELETE /fingerprint/enroll/{finger_id}`

Deletes the enrolled fingerprint at the given ID.

```json
{ "status": "deleted", "finger_id": 1 }
```

### `GET /history/motion` _(to implement)_

Returns a log of motion detection events.

Example response:

```json
{
  "history": [
    { "timestamp": "2026-04-28T10:05:00", "event": "Motion detected" },
    { "timestamp": "2026-04-28T10:05:03", "event": "No motion" }
  ]
}
```

### `GET /history/access` _(to implement)_

Returns a log of all lock/unlock attempts including fingerprint scan results.

Example response:

```json
{
  "history": [
    {
      "timestamp": "2026-04-28T09:00:00",
      "event": "Unlock",
      "result": "Match found! ID: 1"
    },
    {
      "timestamp": "2026-04-28T09:30:00",
      "event": "Unlock attempt",
      "result": "No match found"
    }
  ]
}
```

> **Note:** Additional history endpoints (e.g. enrollment logs, servo state history) may be added in future milestones.

---

## Dashboard Features

The dashboard should provide a real-time overview of the system.

### Overview Cards

- Watering status
- Lighting status
- Current temperature
- Current humidity
- Water level
- GPS location
- Orientation status
- Lock status
- Motion alert status

### Manual Controls

- Open/close valve
- Turn lamp on/off
- Toggle fan
- Toggle heater
- Lock/unlock system

### Automation Controls

- Configure watering interval and duration
- Configure lamp start/end time
- Configure temperature thresholds

---

## Development Roadmap

# **TBD**

---

## Future Improvements

- Mobile app integration
- SMS or push notifications
- Battery backup monitoring
- Camera integration for visual monitoring
- Remote tamper notifications
- Historical analytics dashboards
- Plant-specific automation profiles
- Multi-user support
