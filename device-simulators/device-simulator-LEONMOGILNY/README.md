# 🚨 Device Simulator Example - Reference Implementation

> **⚠️ WARNING: THIS IS A REFERENCE EXAMPLE - DO NOT MODIFY DIRECTLY**
>
> This is a **COMPLETE WORKING** example simulator for demonstration purposes.
> **YOU MUST COPY THIS FOLDER** and customize it for your own 6P3 device.
>
> 👉 **Action Required:** Copy this folder to `device-simulator-YOURNAME/` before making any changes!

## ⚠️ Important: This is an Example

**This folder contains a reference implementation** showing how to build an IoT device simulator with:

- **Environmental Sensors**: Temperature and humidity (updates every 30 seconds)
- **Discrete Sensors**: Motion detector (keyboard 'm'), door sensor (keyboard 'd')
- **Actuators**: Fan (affects temperature), LED (visual indicator)
- **Cloud-to-Device Commands**: Responds to commands from the Expo app
- **Realistic Behavior**: Environmental readings remain stable between scheduled intervals, actuator states update instantly

**This is NOT your assignment submission.** You must copy this folder and customize it for your own 6P3 device requirements.

---

## 🎯 What This Example Demonstrates

This simulator shows you:

✅ How to connect to Azure IoT Hub using MQTT protocol
✅ How to send telemetry data at regular intervals
✅ How to handle Cloud-to-Device (C2D) direct method commands
✅ How to implement interactive keyboard controls for testing
✅ How to maintain realistic sensor behavior (scheduled vs instant updates)
✅ How to implement graceful shutdown and error handling
✅ How to structure device state and telemetry generation

**Study this example to understand the patterns, then implement your own version.**

---

## 📝 Your Task: Customize for Your Device

For **Milestone 4**, you need to:

1. **Copy** this folder to `device-simulator-YOURNAME/` (replace `YOURNAME` with your actual name)
2. **Define** your device's sensors and actuators based on your 6P3 project requirements
3. **Customize** the telemetry structure to match your device
4. **Implement** command handlers for your device's actuators (if any)
5. **Update** keyboard controls to make sense for your device
6. **Test** your simulator with your Azure IoT Hub

📖 See the [Step-by-Step Customization Guide](#-step-by-step-customization-guide) below for detailed instructions.

📚 For complete assignment instructions, see [Milestone 4 Documentation](../docs/src/content/docs/project/milestone-4.mdx).

---

## 🛠️ Step-by-Step Customization Guide

### Step 1: Copy This Folder

```bash
# From the expo/iot-hub-starter/ directory:
cp -r device-simulator-example device-simulator-YOURNAME
cd device-simulator-YOURNAME
```

Replace `YOURNAME` with your actual name (e.g., `device-simulator-emily`, `device-simulator-marcus`).

### Step 2: Update Environment Configuration

1. Copy the example environment file:
   ```bash
   cp .env.example .env
   ```

2. Edit `.env` and add your device's connection string:
   ```env
   DEVICE_CONNECTION_STRING=HostName=YourHub.azure-devices.net;DeviceId=YOUR-DEVICE-ID;SharedAccessKey=...
   TELEMETRY_INTERVAL=30000
   ```

   ⚠️ **Use YOUR device ID** from your Azure IoT Hub (not `temp-sensor-01`).

### Step 3: Define Your Device State Variables

Open `simulator.ts` and find the state variables section (~line 20-30):

```typescript
// Device state (simulated actuators and sensors)
let fanStatus: 'on' | 'off' = 'off';
let ledColor = 'off';
let motionDetected = false;
let doorOpen = false;
```

**Replace these with YOUR device's sensors and actuators.** Examples:

- **Motor-based devices**: `motorSpeed`, `direction`, `isMoving`
- **Smart lock**: `isLocked`, `batteryLevel`, `accessAttempts`
- **Environmental monitor**: `lightIntensity`, `airQuality`, `noiseLevel`
- **Alarm system**: `alarmEnabled`, `zoneStatus`, `lastTrigger`

### Step 4: Customize `generateTelemetry()` Function

Find the `generateTelemetry()` function (~line 60) and update it to match YOUR device's telemetry structure:

```typescript
function generateTelemetry(): Telemetry {
    // YOUR sensor readings and actuator states here
    return {
        // ... your device's data structure
        timestamp: new Date().toISOString(),
    };
}
```

⚠️ **Important:** This structure must match the TypeScript interface you define in `app/types/telemetry.ts` in the Expo app.

### Step 5: Update Command Handlers

Find `registerCommandHandlers()` (~line 170) and replace the example commands with YOUR device's actuator commands:

**Example Commands (DO NOT COPY BLINDLY):**
- Motor device: `SetSpeed`, `ChangeDirection`, `EmergencyStop`
- Smart lock: `Lock`, `Unlock`, `SetAutoLockTimer`
- Alarm: `ArmSystem`, `DisarmSystem`, `TestSiren`

Each command should:
1. Update device state variables
2. Send a response to Azure with status code (200 for success, 400 for errors)
3. Send immediate telemetry update using `await sendTelemetry('command: YourCommand', false)`

### Step 6: Customize Keyboard Controls

Find `setupKeyboardInput()` (~line 300) and update keyboard mappings to make sense for YOUR device:

```typescript
switch (key.name) {
    case 's':  // Example: 's' to toggle speed
        // Your logic here
        break;
    case 'l':  // Example: 'l' to toggle lock
        // Your logic here
        break;
    // ... more controls for your device
}
```

Each keyboard action should trigger an immediate telemetry update.

### Step 7: Test Your Simulator

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the simulator:
   ```bash
   npm run dev
   ```

3. Verify:
   - ✅ Connection to IoT Hub succeeds
   - ✅ Telemetry sends every 30 seconds
   - ✅ Keyboard controls work and send immediate updates
   - ✅ Commands can be received (test from Azure Portal or your app)

---

## ✅ What to Keep (DON'T Change These)

**Keep these parts of the code unchanged** (they handle the heavy lifting):

1. **IoT Hub Connection Logic**
   - `Client.fromConnectionString()` setup
   - `client.open()` connection
   - MQTT protocol usage

2. **Graceful Shutdown**
   - `cleanup()` function
   - Signal handlers (SIGINT, SIGTERM)
   - Proper disconnection from IoT Hub

3. **Keyboard Input Framework**
   - `readline.emitKeypressEvents()` setup
   - Raw mode terminal handling
   - Help system structure

4. **Error Handling Patterns**
   - Try-catch blocks around network operations
   - Error logging format
   - Exit codes

5. **Telemetry Sending Structure**
   - `sendTelemetry()` function framework
   - Message creation with `new Message()`
   - Async/await patterns

**Only customize the CONTENT (what data you send, what commands you handle), not the STRUCTURE.**

---

## 🔄 What to Change (Customize These)

**These are the parts you MUST customize for your device:**

1. **State Variables** (~line 20-30)
   - Replace with your device's sensors and actuators

2. **Telemetry Structure** (~line 60)
   - `generateTelemetry()` function return value
   - Match your device's data requirements

3. **Command Handlers** (~line 170)
   - Replace `TurnFanOn`, `TurnFanOff`, etc. with YOUR commands
   - Implement commands that control YOUR actuators

4. **Keyboard Controls** (~line 300)
   - Map keys to your device's sensors/actuators
   - Update help text accordingly

5. **Console Log Messages**
   - Update emojis and messages to match your device's behavior
   - Make logs descriptive for your use case

---

## 🧪 Testing Your Simulator

### Local Testing Checklist

- [ ] Simulator connects to your IoT Hub successfully
- [ ] Telemetry data structure matches your device requirements
- [ ] Keyboard controls trigger immediate telemetry updates
- [ ] Console logs are clear and descriptive
- [ ] All commands are implemented (if your device has actuators)
- [ ] Commands send immediate telemetry after execution
- [ ] Graceful shutdown works (Ctrl+C exits cleanly)

### Integration Testing

Once your simulator is working locally:

1. **Verify in Azure Portal**
   - Go to IoT Hub → Devices → Your Device
   - Check "Device Twin" to see reported properties
   - Monitor "Message to Device" metrics

2. **Test with Event Hub Listener**
   - Run the Azure Function locally
   - Verify telemetry appears in logs
   - Confirm data structure is correct

3. **Test with Expo App**
   - Run your app
   - Check console logs show your telemetry
   - Define types based on the JSON structure you see
   - Build UI to display your data

---

## 🐛 Troubleshooting

### Connection Issues

**Error: `DEVICE_CONNECTION_STRING not found`**
- Make sure `.env` file exists and contains your connection string
- Verify the connection string format (should start with `HostName=...`)

**Error: `Connection failed: unauthorized`**
- Your connection string is invalid or the device doesn't exist in IoT Hub
- Go to Azure Portal → IoT Hub → Devices → [Your Device] → Copy Primary Connection String

**Error: `ENOTFOUND` or DNS errors**
- Check your internet connection
- Verify the IoT Hub name in your connection string is correct

### Telemetry Not Appearing

- Check Azure Function is running (`npm run dev` in azure-function folder)
- Verify Event Hub connection string in Azure Function `.env`
- Check for TypeScript errors in telemetry structure
- Look for CORS issues in Azure Function logs

### Commands Not Working

- Verify command name matches exactly (case-sensitive)
- Check payload structure matches what your handler expects
- Look for error responses in simulator logs
- Test commands using Azure Portal's "Direct Method" feature first

---

---

## 📋 Prerequisites (Reference)

> **Note:** These instructions are for the example. Follow similar steps for your own device.

- **Node.js 22.x LTS** installed (check with `node --version`)
- Azure IoT Hub with a registered device

## 🔧 Example Setup (Reference)

> **Note:** This shows how the example was configured. Your device will follow a similar pattern.

### Creating a Device in IoT Hub

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to your IoT Hub
3. In the left menu, under **"Device management"**, click **"Devices"**
4. Click **"+ Add Device"**
5. Enter your **Device ID** (e.g., `YOUR-DEVICE-NAME`)
6. Keep defaults: **Authentication type**: Symmetric key, **Auto-generate keys**: ✅ Enabled
7. Click **"Save"**
8. Click on your device → Copy the **"Primary Connection String"**

### Installing Dependencies

```bash
npm install
```

### Environment Configuration

```bash
cp .env.example .env
# Edit .env with your device connection string
```

---

## 🚀 Running the Simulator (Reference)

> **Note:** These commands work for both the example and your customized version.

**Development mode** (auto-reload on changes):

```bash
npm run dev
```

**Production mode** (compiled):

```bash
npm start
```

**Build only**:

```bash
npm run build
```

**Expected output:**

```
🔌 Connecting to Azure IoT Hub...
✅ Connected successfully!
📊 Sending telemetry every 30 seconds

🎮 Keyboard Controls:
  [m] - Trigger motion detection (auto-resets after 2 seconds)
  [d] - Toggle door (open/closed)
  [h] or [?] - Show this help
  [Ctrl+C] - Exit

📤 Sent (scheduled): 22.3°C, 65.2%, Fan: off, LED: off
📤 Sent (scheduled): 21.8°C, 58.7%, Fan: off, LED: off

🚶 Motion detected! Sending immediate telemetry...
📤 Sent (motion event): 21.8°C, 58.7%, Fan: off, LED: off [🚶 Motion]
```

---

## 📊 Example Telemetry Data Format (Reference)

> **Note:** This is the example's telemetry structure. **Your device will have a different structure.**

```json
{
	"temperature": 22.5,
	"humidity": 65.0,
	"timestamp": "2026-04-29T12:34:56.789Z",
	"fanStatus": "off",
	"ledColor": "off",
	"motionDetected": false,
	"doorOpen": false
}
```

**Example Sensor Behavior:**

- **Temperature**: 19-25°C, drops by ~2°C when fan is on
  - Updates on **scheduled intervals** only (every 30 seconds)
- **Humidity**: 50-70% indoor range
  - Updates on **scheduled intervals** only
- **fanStatus/ledColor**: Actuator states
  - Update **instantly** on command
- **motionDetected/doorOpen**: Discrete sensors
  - Trigger **immediate telemetry** when changed

---

## 🎮 Example Cloud-to-Device Commands (Reference)

> **Note:** These are example commands for the reference device. **Your device will have different commands.**

The example simulator responds to these Direct Method commands:

### TurnFanOn

```json
{
	"methodName": "TurnFanOn",
	"payload": {}
}
```

### TurnFanOff

```json
{
	"methodName": "TurnFanOff",
	"payload": {}
}
```

### SetLEDColor

```json
{
	"methodName": "SetLEDColor",
	"payload": { "color": "red" }
}
```

### SetTelemetryInterval

```json
{
	"methodName": "SetTelemetryInterval",
	"payload": { "interval": 15000 }
}
```

---

## 📚 Additional Resources

- [Milestone 4 Documentation](../docs/src/content/docs/project/milestone-4.mdx) - Full assignment instructions
- [Azure IoT Hub Documentation](https://learn.microsoft.com/en-us/azure/iot-hub/) - Official Microsoft docs
- [Azure IoT Device SDK for Node.js](https://github.com/Azure/azure-iot-sdk-node) - SDK reference

---

## 🤝 Getting Help

If you're stuck:

1. **Check the example code** - Read through simulator.ts with the TODO comments
2. **Review Milestone 4 docs** - Step-by-step guide in milestone-4.mdx
3. **Test incrementally** - Start simple, add features one at a time
4. **Ask your team** - Coordinate with teammates on shared components
5. **Check Azure Portal** - Use "Direct Method" feature to test commands manually

---

**Remember:** This is a reference example. Copy it, understand it, then customize it for your own device! 🚀
