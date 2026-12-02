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
	deviceId: 'plant-growth-device';
	moisturePercent: number;
	temperature: number;

	coilOn: boolean;
	fanOn: boolean;
	lampOn: boolean;
	pumpOn: boolean;
}

// ============================================================================
// TODO: CUSTOMIZE - Device State Variables
// Replace these with YOUR device's sensors and actuators
// Examples: motorSpeed, lightIntensity, doorLocked, alarmEnabled, batteryLevel, etc.
// ============================================================================
// Device state (simulated actuators and sensors)
let lastMoisturePercent = 50.0;
let lastTemperature = 22.0;

let coilOn = false;
let fanOn = false;
let lampOn = false;
let pumpOn = false;

let startHour = 0;
let endHour = 0;
let maxTemp = 0;
let minTemp = 0;
let maxMoisture = 0;
let minMoisture = 0;

let MANUAL_OVERRIDE = false;

let currentTelemetryInterval = parseInt(
	process.env.TELEMETRY_INTERVAL || '30000',
	10
);
let telemetryIntervalHandle: NodeJS.Timeout;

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
	if (!MANUAL_OVERRIDE) {
		if (fanOn) {
			lastTemperature -= 2;
			fanOn = false;
		}
		if (coilOn) {
			lastTemperature += 2;
			coilOn = false;
		}

		if (pumpOn) {
			lastMoisturePercent += 5;
			pumpOn = false;
		}

		// Add random variation (±3°C, ±5%)
		lastTemperature = parseFloat(
			(lastTemperature + (Math.random() - 0.5) * 6).toFixed(1)
		);
		lastMoisturePercent = parseFloat(
			(lastMoisturePercent + (Math.random() - 0.5) * 10).toFixed(1)
		);

		if (!fanOn && !coilOn && !pumpOn && !MANUAL_OVERRIDE) {
			let currentTime = new Date();

			if (currentTime.getHours() >= startHour && currentTime.getHours() < endHour) {
				lampOn = true;
			} else {
				lampOn = false;
			}

			if (maxTemp > minTemp) {
				if (lastTemperature > maxTemp) {
					fanOn = true;
				} else if (lastTemperature < minTemp) {
					coilOn = true;
				} else {
					fanOn = false;
					coilOn = false;
				}
			}

			if (maxMoisture > minMoisture) {
				if (lastMoisturePercent > maxMoisture) {
					pumpOn = false;
				} else if (lastMoisturePercent < minMoisture) {
					pumpOn = true;
				}
			}
		}
	}

	return {
		deviceId: 'plant-growth-device',
		temperature: lastTemperature,
		moisturePercent: lastMoisturePercent,
		coilOn,
		fanOn,
		lampOn,
		pumpOn,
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
				moisturePercent: lastMoisturePercent,
				coilOn,
				fanOn,
				lampOn,
				pumpOn,
			};
	const message = new Message(JSON.stringify(telemetry));

	try {
		await client.sendEvent(message);
		const eventInfo = [];
		if (coilOn) eventInfo.push('🔥 Coil');
		if (fanOn) eventInfo.push('💨 Fan');
		if (lampOn) eventInfo.push('💡 Lamp');
		if (pumpOn) eventInfo.push('💧 Pump');
		const events = eventInfo.length > 0 ? ` [${eventInfo.join(', ')}]` : '';

		console.log(
			`📤 Sent (${reason}): ${telemetry.temperature}°C, ${telemetry.moisturePercent}%, Coil: ${coilOn ? 'On' : 'Off'}, Fan: ${fanOn ? 'On' : 'Off'}, Lamp: ${lampOn ? 'On' : 'Off'}, Pump: ${pumpOn ? 'On' : 'Off'}, ${events}`
		);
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
	client.onDeviceMethod(
		'is_online',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log(`🎛️  Command received: is_online`);

			response.send(
				200,
				null,
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);
		}
	);
	
	client.onDeviceMethod(
		'reboot',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log(`🎛️  Command received: reboot`);

			// Randomly decides if it succeeded or not

			if (Math.random() < 0.5) {
				console.log("success");
			response.send(
				200,
				{
					details: "Devices initialized successfully"
				},
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);
		} else {
			console.log("failure");
			response.send(
				500,
				{
					details: ["one device", "two devices", "etc."]
				},
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);
		}
		}
	);

	client.onDeviceMethod(
		'control_actuator',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log(`🎛️  Command received: control_actuator`);

			try {
				const data = request.payload;

				if (data.action === undefined || data.value === undefined) {
					throw new Error('Missing action or value in payload');
				}

				switch (data.action) {
					case "FAN":
						if (data.value === "1") {
							fanOn = true;
						} else if (data.value === "0") {
							fanOn = false;
						}
						break;
					case "HEATING_COIL":
						if (data.value === "1") {
							coilOn = true;
						} else if (data.value === "0") {
							coilOn = false;
						}
						break;
					case "UV_LAMP":
						if (data.value === "1") {
							lampOn = true;
						} else if (data.value === "0") {
							lampOn = false;
						}
						break;
					case "WATER_PUMP":
						if (data.value === "1") {
							pumpOn = true;
						} else if (data.value === "0") {
							pumpOn = false;
						}
						break;
					default:
						response.send(
							400,
							{ details: `Device ${data.action} not found` },
							(err) => {
								if (err)
									console.error(
										'❌ Error sending method response:',
										err
									);
							}
						);
						return;
					break;
				}

				MANUAL_OVERRIDE = true;

				sendTelemetry();

				response.send(
					200,
					{
						details: `Device ${data.action} updated`
					},
					(err) => {
						if (err)
							console.error('❌ Error sending method response:', err);
					}
				);
				return;
			} catch (error) {
				response.send(
					400,
					{ details: 'Invalid Payload' },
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
		}
	);

	client.onDeviceMethod(
		'config',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log(`🎛️  Command received: config`);

			try {
				const config = request.payload;

				if (config.startHour === undefined 
					|| config.endHour === undefined 
					|| config.maxTemp === undefined 
					|| config.minTemp === undefined 
					|| config.maxMoisture === undefined 
					|| config.minMoisture === undefined 
					|| config.manualOverride === undefined) {
						throw new Error('Missing required config parameters');
					}

				startHour = config.startHour;
				endHour = config.endHour;
				maxTemp = config.maxTemp;
				minTemp = config.minTemp;
				maxMoisture = config.maxMoisture;
				minMoisture = config.minMoisture;

				MANUAL_OVERRIDE = config.manualOverride;

				console.log(config)

				response.send(
					200,
					{ details: "Config updated" },
					(err) => {
						if (err)
							console.error('❌ Error sending method response:', err);
					}
				);

			} catch (error) {
				console.error('❌ Error processing config command:', error);
				response.send(
					400,
					{ details: "Invalid payload" },
					(err) => {
						if (err)
							console.error(
								'❌ Error sending method response:',
								err
							);
					}
				);
			}

			// Send telemetry immediately to update app UI (reuse current temp/humidity)
			await sendTelemetry(`command: Config`, false);
		}
	);

	client.onDeviceMethod(
		'getConfig',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log(`🎛️  Command received: getConfig`);

			response.send(
					200,
					{ startHour, endHour, maxTemp, minTemp, maxMoisture, minMoisture },
					(err) => {
						if (err)
							console.error('❌ Error sending method response:', err);
					}
				);

			// Send telemetry immediately to update app UI (reuse current temp/humidity)
			await sendTelemetry(`command: Config`, false);
		}
	);

		client.onDeviceMethod(
		'switchTelemetryMode',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log(`🎛️  Command received: switchTelemetryMode`);

			try {
				const data = request.payload;

				if (data.mode === undefined) {
					throw new Error('Missing required mode parameters');
				}

				switch (data.mode) {
					case "normal":
						currentTelemetryInterval = parseInt(
							process.env.TELEMETRY_INTERVAL || '30000',
							10
						);
						break;
					case "fast":
						currentTelemetryInterval = 5000;
						break;
					case "turbo":
						currentTelemetryInterval = 1000;
						break;
					default:
						throw new Error("Invalid mode");
				}

				clearInterval(telemetryIntervalHandle);
				telemetryIntervalHandle = setInterval(
				sendTelemetry,
				currentTelemetryInterval
			);

				console.log(data.mode)

				response.send(
					200,
					{ details: "Telemetry mode updated" },
					(err) => {
						if (err)
							console.error('❌ Error sending method response:', err);
					}
				);

			} catch (error) {
				console.error('❌ Error processing config command:', error);
				response.send(
					400,
					{ details: "Invalid payload/mode" },
					(err) => {
						if (err)
							console.error(
								'❌ Error sending method response:',
								err
							);
					}
				);
			}

			// Send telemetry immediately to update app UI (reuse current temp/humidity)
			await sendTelemetry(`command: switchTelemetryMode`, false);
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
			case 'w':
				lastTemperature += 1;
				console.log(
					'\n🌡️  Increased temperature by 1°C for testing. Sending immediate telemetry...'
				);
				await sendTelemetry('temperature increase', false);
				break;

			case 's':
				lastTemperature -= 1;
				console.log(
					'\n🌡️  Decreased temperature by 1°C for testing. Sending immediate telemetry...'
				);
				await sendTelemetry('temperature decrease', false);
				break;

			case 'a':
				lastMoisturePercent -= 5;
				console.log(
					'\n💧 Decreased moisture by 5% for testing. Sending immediate telemetry...'
				);
				await sendTelemetry('moisture decrease', false);
				break;

			case 'd':
				lastMoisturePercent += 5;
				console.log(
					'\n💧 Increased moisture by 5% for testing. Sending immediate telemetry...'
				);
				await sendTelemetry('moisture increase', false);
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
	console.log('  w  - Increase temperature by 1°C (sends immediately)');
	console.log('  s  - Decrease temperature by 1°C (sends immediately)');
	console.log('  a  - Decrease moisture by 5% (sends immediately)');
	console.log('  d  - Increase moisture by 5% (sends immediately)');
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
