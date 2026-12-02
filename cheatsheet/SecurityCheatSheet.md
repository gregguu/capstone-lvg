# Demo Cheat Sheet Security Subsystem

## Pre-demo setup (do once, day-of)

```powershell
az login
az configure --defaults iothub=capstone-lvg-iot-hub
```

Verify:

```powershell
az iot hub device-identity show --device-id security-device
```

## The two windows to have open

| Window                | Command                                                                  | Purpose                                              |
| --------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------- |
| **Window 1 Monitor**  | `az iot hub monitor-events --device-id security-device --properties all` | Live cloud telemetry stream keep running entire demo |
| **Window 2 Commands** | (run direct methods here)                                                | Where you type the commands below                    |

Optional Window 3: SSH to reTerminal with `journalctl -u security-backend -f` to show on-device logs.

## Azure CLI commands (run in Window 2)

```powershell
# Health check device is online
az iot hub invoke-device-method --device-id security-device --method-name is_online

# Lock the door
az iot hub invoke-device-method --device-id security-device --method-name LockDoor

# Unlock the door
az iot hub invoke-device-method --device-id security-device --method-name UnlockDoor

# Generic actuator control (project-wide convention)
az iot hub invoke-device-method --device-id security-device --method-name control_actuator --method-payload '{\"actuator\":\"servo\",\"state\":\"lock\"}'

# Simulate fingerprint match (backup if hardware fails triggers 5s auto-unlock)
az iot hub invoke-device-method --device-id security-device --method-name SimulateFingerprint --method-payload '{\"matched\":true}'

# Enroll a fingerprint (then place finger on sensor twice)
az iot hub invoke-device-method --device-id security-device --method-name EnrollFingerprint --method-payload '{\"fingerId\":5}'

# Delete a fingerprint
az iot hub invoke-device-method --device-id security-device --method-name DeleteFingerprint --method-payload '{\"fingerId\":5}'

# Cancel an in-progress enrollment
az iot hub invoke-device-method --device-id security-device --method-name CancelEnrollment
```

## Quick reference telemetry shape

```json
{
  "deviceId": "security-device",
  "timestamp": "2026-05-25T19:30:00.000Z",
  "doorLocked": true,
  "motionDetected": false,
  "lastFingerprint": {
    "matched": true,
    "id": 3,
    "confidence": 156,
    "message": "Match found"
  },
  "enrolledIds": [1, 2, 3],
  "enrollment": { "state": "idle", "fingerId": null, "message": "" }
}
```

## If something breaks during demo

| Problem                        | Fix                                                             |
| ------------------------------ | --------------------------------------------------------------- |
| Servo doesn't move             | `sudo systemctl restart security-backend` on Pi, wait 5s, retry |
| Real finger not matching       | Use `SimulateFingerprint matched=true` instead                  |
| PIR not firing                 | Wave bigger / closer; or skip motion demo, focus on door        |
| `monitor-events` shows nothing | Pi service may be down `sudo systemctl status security-backend` |
| App shows "disconnected"       | Restart Expo bundler: `Ctrl+C` then `bun run start --clear`     |
| Phone won't connect to app     | Ensure phone and laptop are on same WiFi                        |
| "Not authorized" from CLI      | Run `az login` again                                            |

## Hardware pin reference

| Component   | GPIO | Grove port |
| ----------- | ---- | ---------- |
| Servo       | 12   | `PWM`      |
| PIR motion  | 16   | `D16`      |
| Fingerprint | UART | `UART`     |

## Reterminal service commands

```bash
ssh gregguu@raspberrypi

# Status
sudo systemctl status security-backend

# Logs (live)
journalctl -u security-backend -f

# Last 50 log lines
journalctl -u security-backend -n 50

# Restart
sudo systemctl restart security-backend

# Stop / start
sudo systemctl stop security-backend
sudo systemctl start security-backend
```
