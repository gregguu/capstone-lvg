# IoT Hub Expo App - Team Collaboration Guide

This Expo app is designed for **team collaboration** on Milestone 4 (IoT Integration). Each team member works on their own device tab independently, then integrates for Milestone 5.

## 📱 Tab Structure

The app has **3 device tabs** (one for each team member):

| Tab      | File                     | Student   | Color            | Purpose            |
| -------- | ------------------------ | --------- | ---------------- | ------------------ |
| Device 1 | `app/(tabs)/device1.tsx` | Student 1 | Blue (#3b82f6)   | Your first device  |
| Device 2 | `app/(tabs)/device2.tsx` | Student 2 | Purple (#8b5cf6) | Your second device |
| Device 3 | `app/(tabs)/device3.tsx` | Student 3 | Amber (#f59e0b)  | Your third device  |

**For 2-person teams:** Device 3 tab can be hidden by uncommenting `href: null` in `app/(tabs)/_layout.tsx`.

## 🚀 Setup Instructions

### 1. Install Dependencies

```bash
bun install
```

### 2. Configure Environment Variables

Create a `.env` file in the `app/` directory:

```bash
# Azure Function URL (from your Azure deployment)
EXPO_PUBLIC_API_BASE_URL=https://YOUR-FUNCTION-APP.azurewebsites.net

# Your Device ID (from Azure IoT Hub)
EXPO_PUBLIC_DEVICE_ID=your-device-id-here
```

### 3. Configure Team Device IDs

Edit `config/devices.ts` and add your team's device IDs:

```typescript
export const TEAM_DEVICES = {
	device1: 'student1-temp-sensor', // Student 1: Replace with your device ID
	device2: 'student2-led-strip', // Student 2: Replace with your device ID
	device3: 'student3-motion-sensor', // Student 3: Replace with your device ID
};
```

### 4. Run the App

```bash
bun run start
```

Then:

- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go for physical device

## 👤 Your Device Tab

**Each student should ONLY edit their assigned tab file:**

| You Are   | Edit This File           | Filter Device ID       |
| --------- | ------------------------ | ---------------------- |
| Student 1 | `app/(tabs)/device1.tsx` | `TEAM_DEVICES.device1` |
| Student 2 | `app/(tabs)/device2.tsx` | `TEAM_DEVICES.device2` |
| Student 3 | `app/(tabs)/device3.tsx` | `TEAM_DEVICES.device3` |

**⚠️ DO NOT edit other team members' tab files!** This prevents merge conflicts.

## 📋 Development Workflow

Follow these steps IN ORDER for your device tab:

### Step 1: Configure Device ID

- Update `TEAM_DEVICES.deviceX` in `config/devices.ts`
- Make sure it matches your Azure IoT Hub device ID

### Step 2: Test Console Logs

- Run your device simulator (see `device-simulator-example/`)
- Run the Expo app and navigate to YOUR tab
- Check Metro console for `📡 Raw telemetry received:` logs
- Copy the JSON structure you see

### Step 3: Define TypeScript Types

- Go to `types/telemetry.ts`
- Create an interface matching your JSON structure
- Add it to the `TelemetryReading` union type

Example:

```typescript
// types/telemetry.ts

// Student 2: LED Strip
export interface LEDTelemetry extends BaseTelemetry {
	deviceId: 'student2-led-strip'; // Use your actual device ID
	type: 'led';
	color: string;
	brightness: number;
	isOn: boolean;
}

// Add to union type
export type TelemetryReading =
	| TempHumidTelemetry // Student 1
	| LEDTelemetry // Student 2
	| MotionTelemetry; // Student 3
```

### Step 4: Build Your UI

- Replace the TODO sections in your tab file
- Display sensor readings with styled cards
- Add command controls if you have actuators
- Test thoroughly before moving on

Example:

```typescript
{/* Replace the JSON dump with actual UI */}
<View style={styles.section}>
	<Text style={styles.sectionTitle}>💡 LED Status</Text>
	<View style={[styles.card, { backgroundColor: data.color }]}>
		<Text style={styles.valueText}>
			{data.isOn ? 'ON' : 'OFF'}
		</Text>
		<Text style={styles.subText}>
			Brightness: {data.brightness}%
		</Text>
	</View>
</View>
```

### Step 5: Optional - Add Charts

If your device needs historical visualization (temperature trends, etc.):

```bash
bun add react-native-chart-kit react-native-svg
```

See `app/index.tsx.REFERENCE-OLD` for LineChart examples.

**Skip this step if your device doesn't need charts!**

## 🤝 Team Coordination

### File Ownership Rules

| File                     | Who Can Edit                         |
| ------------------------ | ------------------------------------ |
| `app/(tabs)/device1.tsx` | **Student 1 ONLY**                   |
| `app/(tabs)/device2.tsx` | **Student 2 ONLY**                   |
| `app/(tabs)/device3.tsx` | **Student 3 ONLY**                   |
| `types/telemetry.ts`     | **ALL** (add your own interface)     |
| `types/commands.ts`      | **ALL** (add your own command types) |
| `config/devices.ts`      | **ALL** (update your device ID)      |
| `config/api.ts`          | **SHARED** (coordinate changes)      |

### Communication Checklist

Before committing code, verify:

1. ✅ You ONLY modified YOUR tab file
2. ✅ You added your types (didn't delete others')
3. ✅ Your device ID is correctly configured
4. ✅ Your tab compiles without errors
5. ✅ You tested with your device simulator
6. ✅ You informed your team in the group chat

### Git Workflow (Milestone 5)

```bash
# Create a branch for your work
git checkout -b feature/student1-temp-sensor

# Make your changes to YOUR tab only
git add app/(tabs)/device1.tsx types/telemetry.ts config/devices.ts

# Commit with clear message
git commit -m "feat: Add temperature sensor UI for Device 1"

# Push and create PR
git push origin feature/student1-temp-sensor

# Team reviews and merges
```

## 🧪 Testing Your Tab

### Test Independently (Milestone 4)

Each student should test with:

1. Their own Azure IoT Hub
2. Their own device simulator
3. Their own Azure Function deployment
4. Their own tab in the Expo app

**You should NOT see other students' data yet!**

### Test Together (Milestone 5)

Once merged:

1. Team uses ONE shared Azure IoT Hub
2. All 3 device simulators running simultaneously
3. ONE shared Azure Function deployment
4. All 3 tabs show live data

## 🎨 Customizing Your Tab

### Change Tab Icon and Label

Edit `app/(tabs)/_layout.tsx`:

```typescript
<Tabs.Screen
	name="device2"
	options={{
		title: 'LED Strip',           // Change this
		tabBarLabel: 'LED',            // Change this
		tabBarIcon: () => '💡',        // Change this emoji
		headerTitle: 'LED Strip Monitor', // Change this
	}}
/>
```

### Change Header Color

In your tab file (e.g., `device2.tsx`), update the styles:

```typescript
header: {
	backgroundColor: '#8b5cf6', // Your color here
	// ...
},
```

### Add Command Buttons

Example for sending commands:

```typescript
import { sendCommand } from '../../services/api';

// In your component
const handleTurnOn = async () => {
	try {
		await sendCommand(TEAM_DEVICES.device2, {
			method: 'TurnOn',
			payload: {},
		});
		Alert.alert('Success', 'LED turned on');
	} catch (error) {
		Alert.alert('Error', error.message);
	}
};

// In your UI
<Pressable
	onPress={handleTurnOn}
	style={styles.button}
>
	<Text style={styles.buttonText}>Turn On</Text>
</Pressable>
```

## 🔧 Troubleshooting

### "Waiting for Data" Never Changes

Check:

1. Device simulator is running (`npm start` in `device-simulator-example/`)
2. Azure Function is deployed and running
3. `EXPO_PUBLIC_API_BASE_URL` is correct in `.env`
4. Device ID in `TEAM_DEVICES.deviceX` matches simulator
5. Console shows `📡 Raw telemetry received:` logs

### "Connection Error" on Launch

Check:

1. Azure Function URL is accessible (test in browser)
2. SignalR negotiation endpoint works: `https://YOUR-FUNCTION.azurewebsites.net/api`
3. CORS is configured in Azure Function
4. You're not using `localhost` on a physical device

### TypeScript Errors

Common issues:

- Forgot to add your interface to `TelemetryReading` union type
- Property names don't match JSON from simulator
- Missing `deviceId` and `timestamp` fields (required by `BaseTelemetry`)

### Seeing Other Students' Data

This means:

- You're filtering by the wrong device ID
- Check line ~70 in your tab file: `if (reading.deviceId === TEAM_DEVICES.deviceX)`
- Make sure `TEAM_DEVICES.deviceX` is YOUR device ID

## 📚 Additional Resources

- **Full Example:** See `app/index.tsx.REFERENCE-OLD` for complete implementation
- **Expo Router Docs:** https://docs.expo.dev/router/introduction/
- **React Native Components:** https://reactnative.dev/docs/components-and-apis
- **Chart Library:** https://github.com/indiespirit/react-native-chart-kit
- **Milestone 4 Instructions:** See course documentation site
