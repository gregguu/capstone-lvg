/**
 * 🚨 DEVICE SIMULATOR EXAMPLE - REFERENCE IMPLEMENTATION
 *
 * This is a COMPLETE WORKING example simulator for a temperature/humidity/motion/door/LED device.
 *
 * YOUR TASK: Copy this file to ../device-simulator-YOURNAME/ and customize for YOUR 6P3 device.
 *
 * CUSTOMIZATION POINTS (marked with TODO below):
 * 1. Device state variables (~line 40)
 * 2. generateTelemetry() function (~line 70)
 * 3. Command handlers (~line 180)
 * 4. Keyboard controls (~line 310)
 *
 * KEEP UNCHANGED:
 * - IoT Hub connection setup
 * - MQTT protocol usage
 * - Graceful shutdown (cleanup function)
 * - Keyboard input framework
 * - Error handling patterns
 *
 * See README.md for detailed customization instructions.
 */

import 'dotenv/config';
import {
	Client,
	Message,
	DeviceMethodRequest,
	DeviceMethodResponse,
} from 'azure-iot-device';
import { Mqtt } from 'azure-iot-device-mqtt';
import * as readline from 'readline';

interface Telemetry {
	temperature: number;
	humidity: number;
	timestamp: string;
	fanStatus?: 'on' | 'off';
	ledColor?: string;
	motionDetected?: boolean;
	doorOpen?: boolean;
}

// ============================================================================
// TODO: CUSTOMIZE - Device State Variables
// Replace these with YOUR device's sensors and actuators
// Examples: motorSpeed, lightIntensity, doorLocked, alarmEnabled, batteryLevel, etc.
// ============================================================================
// Device state (simulated actuators and sensors)
let fanStatus: 'on' | 'off' = 'off';
let ledColor = 'off';
let motionDetected = false;
let doorOpen = false;
let currentTelemetryInterval = parseInt(
	process.env.TELEMETRY_INTERVAL || '30000',
	10
);
let telemetryIntervalHandle: NodeJS.Timeout;

// Track current temp/humidity (only updates on scheduled intervals)
let lastTemperature = 22.0;
let lastHumidity = 60.0;

// Configuration
const connectionString = process.env.DEVICE_CONNECTION_STRING;

if (!connectionString) {
	console.error('❌ DEVICE_CONNECTION_STRING not found in .env file');
	console.error(
		'Please copy .env.example to .env and add your device connection string'
	);
	process.exit(1);
}

// Create IoT Hub client
const client = Client.fromConnectionString(connectionString, Mqtt);

// ============================================================================
// TODO: CUSTOMIZE - Telemetry Generation
// Replace with YOUR device's sensor readings and actuator states
// This structure must match the interface you define in app/types/telemetry.ts
//
// Examples:
// - Motor device: speed, direction, isMoving, batteryLevel
// - Smart lock: isLocked, batteryLevel, accessAttempts, lastAccess
// - Environmental: lightIntensity, airQuality, noiseLevel, temperature
// - Alarm system: alarmEnabled, zoneStatus, batteryLevel, lastTrigger
// ============================================================================
/**
 * Generate realistic temperature and humidity values
 *
 * Temperature is affected by fan status (fan cools by ~2°C).
 * Adds random variation to simulate real sensor behavior.
 *
 * @returns Telemetry object with current readings and actuator/sensor states
 */
function generateTelemetry(): Telemetry {
	// Base values with realistic variation
	let baseTemp = 22; // 22°C room temperature
	const baseHumidity = 60; // 60% humidity

	// Fan lowers temperature
	if (fanStatus === 'on') {
		baseTemp -= 2;
	}

	// Add random variation (±3°C, ±10%)
	lastTemperature = parseFloat(
		(baseTemp + (Math.random() - 0.5) * 6).toFixed(1)
	);
	lastHumidity = parseFloat(
		(baseHumidity + (Math.random() - 0.5) * 20).toFixed(1)
	);

	return {
		temperature: lastTemperature,
		humidity: lastHumidity,
		timestamp: new Date().toISOString(),
		fanStatus,
		ledColor,
		motionDetected,
		doorOpen,
	};
}

/**
 * Send telemetry message to IoT Hub
 *
 * Can either generate new sensor values or reuse previous ones.
 * Automatically resets motion sensor after a delay.
 *
 * @param reason - Why telemetry is being sent (for logging)
 * @param generateNew - Whether to generate new temp/humidity values (default: true)
 *                      Set to false when sending actuator/sensor state updates
 *
 * @example
 * ```ts
 * // Scheduled reading with new values
 * await sendTelemetry('scheduled', true);
 *
 * // Command response (reuse previous values)
 * await sendTelemetry('command: TurnFanOn', false);
 * ```
 */
async function sendTelemetry(
	reason: string = 'scheduled',
	generateNew: boolean = true
): Promise<void> {
	const telemetry = generateNew
		? generateTelemetry()
		: {
				temperature: lastTemperature,
				humidity: lastHumidity,
				timestamp: new Date().toISOString(),
				fanStatus,
				ledColor,
				motionDetected,
				doorOpen,
			};
	const message = new Message(JSON.stringify(telemetry));

	try {
		await client.sendEvent(message);
		const eventInfo = [];
		if (motionDetected) eventInfo.push('🚶 Motion');
		if (doorOpen) eventInfo.push('🚪 Door');
		const events = eventInfo.length > 0 ? ` [${eventInfo.join(', ')}]` : '';

		console.log(
			`📤 Sent (${reason}): ${telemetry.temperature}°C, ${telemetry.humidity}%, Fan: ${fanStatus}, LED: ${ledColor}${events}`
		);

		// Auto-reset motion sensor after sending
		if (motionDetected) {
			setTimeout(async () => {
				motionDetected = false;
				console.log('   Motion sensor reset - sending update...');
				await sendTelemetry('motion cleared', false);
			}, 2000);
		}
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : 'Unknown error';
		console.error('❌ Error sending message:', errorMessage);
	}
}

// ============================================================================
// TODO: CUSTOMIZE - Command Handlers
// Replace with commands for YOUR device's actuators
//
// Examples:
// - Motor device: SetSpeed, ChangeDirection, EmergencyStop
// - Smart lock: Lock, Unlock, SetAutoLockTimer
// - Alarm system: ArmSystem, DisarmSystem, TestSiren
// - Environmental: SetThreshold, EnableAlert, ResetSensor
//
// Each command should:
// 1. Update device state variables (defined above)
// 2. Send response to Azure with status code (200 for success, 400+ for errors)
// 3. Send immediate telemetry update using: await sendTelemetry('command: YourCommand', false)
// ============================================================================
/**
 * Register Cloud-to-Device (C2D) command handlers (Direct Methods)
 *
 * Allows the Expo app to control the simulated device:
 * - TurnFanOn/TurnFanOff: Control cooling fan
 * - SetLEDColor: Change LED color (string payload)
 * - SetTelemetryInterval: Adjust reporting frequency (ms)
 *
 * All commands send immediate telemetry update to reflect new state.
 */
function registerCommandHandlers(): void {
	// Command: Turn Fan On
	client.onDeviceMethod(
		'TurnFanOn',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log('🎛️  Command received: TurnFanOn');
			fanStatus = 'on';

			response.send(
				200,
				{ message: 'Fan turned on', fanStatus },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			// Send telemetry immediately to update app UI (reuse current temp/humidity)
			await sendTelemetry('command: TurnFanOn', false);
		}
	);

	// Command: Turn Fan Off
	client.onDeviceMethod(
		'TurnFanOff',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log('🎛️  Command received: TurnFanOff');
			fanStatus = 'off';

			response.send(
				200,
				{ message: 'Fan turned off', fanStatus },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			// Send telemetry immediately to update app UI (reuse current temp/humidity)
			await sendTelemetry('command: TurnFanOff', false);
		}
	);

	// Command: Set LED Color
	client.onDeviceMethod(
		'SetLEDColor',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			const { color } = request.payload || {};
			console.log(`🎛️  Command received: SetLEDColor (${color})`);

			if (!color) {
				response.send(
					400,
					{ error: 'Color parameter required' },
					(err) => {
						if (err)
							console.error(
								'❌ Error sending method response:',
								err
							);
					}
				);
				return;
			}

			ledColor = color;

			response.send(
				200,
				{ message: `LED color set to ${color}`, ledColor },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			// Send telemetry immediately to update app UI (reuse current temp/humidity)
			await sendTelemetry(`command: SetLEDColor(${color})`, false);
		}
	);

	// Command: Set Telemetry Interval
	client.onDeviceMethod(
		'SetTelemetryInterval',
		(request: DeviceMethodRequest, response: DeviceMethodResponse) => {
			const { interval } = request.payload || {};
			console.log(
				`🎛️  Command received: SetTelemetryInterval (${interval}ms)`
			);

			if (!interval || interval < 1000) {
				response.send(
					400,
					{ error: 'Interval must be at least 1000ms' },
					(err) => {
						if (err)
							console.error(
								'❌ Error sending method response:',
								err
							);
					}
				);
				return;
			}

			// Clear old interval and set new one
			clearInterval(telemetryIntervalHandle);
			currentTelemetryInterval = interval;
			telemetryIntervalHandle = setInterval(
				sendTelemetry,
				currentTelemetryInterval
			);

			response.send(
				200,
				{
					message: `Telemetry interval updated to ${interval}ms`,
					interval,
				},
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);
		}
	);

	console.log('✅ Command handlers registered');
}

// ============================================================================
// TODO: CUSTOMIZE - Keyboard Controls
// Replace with controls that make sense for YOUR device
//
// Examples:
// - Motor device: 's' to toggle speed, 'd' to change direction, 'e' for emergency stop
// - Smart lock: 'l' to toggle lock, 'b' to check battery, 't' to test tamper alert
// - Alarm system: 'a' to arm/disarm, 't' to test siren, 'z' to trigger zone
// - Environmental: 't' to toggle threshold alerts, 'c' to calibrate sensors
//
// Each key press should:
// 1. Update the relevant state variable
// 2. Log the action to console
// 3. Trigger immediate telemetry update: await sendTelemetry('your event', false)
// ============================================================================
/**
 * Setup keyboard input for interactive sensor simulation
 *
 * Allows triggering sensors manually for testing:
 * - 'm' = Motion detected
 * - 'd' = Toggle door open/closed
 * - 'h' or '?' = Show help
 * - 'q' = Quit simulator
 */
function setupKeyboardInput(): void {
	readline.emitKeypressEvents(process.stdin);

	if (process.stdin.isTTY) {
		process.stdin.setRawMode(true);
	}

	process.stdin.on('keypress', async (str, key) => {
		if (!key) return;

		switch (key.name) {
			case 'm':
				console.log(
					'\n🚶 Motion detected! Sending immediate telemetry...'
				);
				motionDetected = true;
				await sendTelemetry('motion event', false);
				break;

			case 'd':
				doorOpen = !doorOpen;
				console.log(
					`\n🚪 Door ${doorOpen ? 'opened' : 'closed'}! Sending immediate telemetry...`
				);
				await sendTelemetry('door event', false);
				break;

			case 'h':
			case '?':
				printHelp();
				break;

			case 'q':
				await cleanup('user quit');
				break;
		}
	});
}

/**
 * Print keyboard controls help
 */
function printHelp(): void {
	console.log('\n═══════════════════════════════════════════');
	console.log('⌨️  KEYBOARD CONTROLS');
	console.log('═══════════════════════════════════════════');
	console.log('  m  - Trigger motion sensor (sends immediately)');
	console.log('  d  - Toggle door sensor (sends immediately)');
	console.log('  h  - Show this help');
	console.log('  q  - Quit simulator');
	console.log('═══════════════════════════════════════════\n');
}

/*
 * Main entry point for the device simulator.
 * Establishes connection, registers command handlers,
 * and starts telemetry transmission loop.
 *
 * @throws Error if connection to IoT Hub fails
 **
 * Connect to IoT Hub and start sending telemetry
 */
async function main(): Promise<void> {
	console.log('🔌 Connecting to Azure IoT Hub...');

	try {
		await client.open();
		console.log('✅ Connected successfully!');

		// Register command handlers
		registerCommandHandlers();

		console.log(
			`📊 Sending telemetry every ${currentTelemetryInterval / 1000} seconds`
		);
		console.log('🎛️  Listening for commands from IoT Hub...');

		// Setup keyboard input for interactive sensor simulation
		setupKeyboardInput();
		printHelp();

		// Send first message immediately
		await sendTelemetry('startup');

		// Then send at regular intervals
		telemetryIntervalHandle = setInterval(
			() => sendTelemetry('scheduled'),
			currentTelemetryInterval
		);
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : 'Unknown error';
		console.error('❌ Connection failed:', errorMessage);
		process.exit(1);
	}
}

/**
 * Graceful shutdown handler
 *
 * Cleans up resources when the simulator is stopped:
 * - Stops telemetry interval
 * - Closes IoT Hub connection
 * - Exits cleanly
 *
 * This prevents orphaned timers and ensures the device
 * properly disconnects from IoT Hub.
 */
async function cleanup(signal: string): Promise<void> {
	console.log(`\n\n👋 Received ${signal}, shutting down device simulator...`);

	try {
		// Clear telemetry interval
		if (telemetryIntervalHandle) {
			clearInterval(telemetryIntervalHandle);
			console.log('✅ Stopped telemetry interval');
		}

		// Close IoT Hub connection
		if (client) {
			await client.close();
			console.log('✅ Disconnected from IoT Hub');
		}

		console.log('🎉 Shutdown complete');
		process.exit(0);
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : 'Unknown error';
		console.error('❌ Error during shutdown:', errorMessage);
		process.exit(1);
	}
}

// Register shutdown handlers for various signals
// SIGINT: Ctrl+C from terminal
process.on('SIGINT', () => cleanup('SIGINT'));

// SIGTERM: Kill command (e.g., systemctl stop, docker stop)
process.on('SIGTERM', () => cleanup('SIGTERM'));

// Cleanup on normal exit (if main() completes)
process.on('exit', (code) => {
	if (code === 0) {
		console.log('👋 Exiting...');
	}
});

// Handle uncaught exceptions (last resort)
process.on('uncaughtException', (error) => {
	console.error('❌ Uncaught exception:', error);
	cleanup('uncaughtException');
});

// Start the simulator
main().catch((error) => {
	console.error('❌ Fatal error:', error);
	process.exit(1);
});
