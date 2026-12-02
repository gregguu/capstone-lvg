/**
 * 🚨 DEVICE SIMULATOR EXAMPLE - REFERENCE IMPLEMENTATION
 *
 * This is a COMPLETE WORKING example simulator for a temperature/humidity/motion/door/LED device.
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

// mirrors my python output
interface Telemetry {
	deviceId: "tracking-device";
	timestamp: string;

	gps: {
		latitude: number;
		longitude: number;
		fix: boolean;
		unit: string;
	};

	accelerometer: {
		x: number;
		y: number;
		z: number;
		magnitude: number;
		unit: string;
	};

	environment: {
		temperature: number;
		humidity: number;
	};
}

// Device state (simulated actuators and sensors)
let latitude = 45.4215;
let longitude = -75.6972;

let simulateMovement = true;

let accelX = 0;
let accelY = 0;
let accelZ = 1;

let yaw = 0;



let currentTelemetryInterval = parseInt(
	process.env.TELEMETRY_INTERVAL || '2000',
	10
);

let telemetryIntervalHandle: NodeJS.Timeout;

// Track current temp/humidity (only updates on scheduled intervals)
let temperature = 22.0;
let humidity = 60.0;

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


function updateGPS(): void {
	if (!simulateMovement) return;

	latitude += (Math.random() - 0.5) * 0.00005;
	longitude += (Math.random() - 0.5) * 0.00005;
}

function updateAccelerometer(): void {

	accelX = parseFloat(
		((Math.random() - 0.5) * 0.4).toFixed(3)
	);

	accelY = parseFloat(
		((Math.random() - 0.5) * 0.4).toFixed(3)
	);

	accelZ = parseFloat(
		(0.8 + Math.random() * 0.4).toFixed(3)
	);

	yaw += (Math.random() - 0.5) * 10;

	if (yaw > 360) yaw -= 360;
	if (yaw < 0) yaw += 360;
}

function updateEnvironment(): void {

	temperature = parseFloat(
		(22 + (Math.random() - 0.5) * 3).toFixed(1)
	);

	humidity = parseFloat(
		(60 + (Math.random() - 0.5) * 8).toFixed(1)
	);
}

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
	updateGPS();
	updateAccelerometer();
	updateEnvironment();

	const magnitude = Math.sqrt(
		accelX ** accelX +
		accelY ** accelY +
		accelZ ** accelZ
	);

	return {
		deviceId: "tracking-device",
		timestamp: new Date().toISOString(),

		gps: {
			latitude,
			longitude,
			fix: true,
			unit: "°"
		},

		accelerometer: {
			x: accelX,
			y: accelY,
			z: accelZ,
			magnitude: parseFloat(
				magnitude.toFixed(3)
			),
			unit: "g"
		},

		environment: {
			temperature,
			humidity,
		},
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

	// Either generate fresh telemetry
	// or reuse current simulator state
	const telemetry = generateNew
		? generateTelemetry()
		: (() => {

			const magnitude = Math.sqrt(
				accelX ** 2 +
				accelY ** 2 +
				accelZ ** 2
			);

			return {
				deviceId: "tracking-device",

				gps: {
					latitude: Number(latitude.toFixed(6)),
					longitude: Number(longitude.toFixed(6)),
					fix: true,
					unit: "°"
				},

				accelerometer: {
					x: Number(accelX.toFixed(3)),
					y: Number(accelY.toFixed(3)),
					z: Number(accelZ.toFixed(3)),
					magnitude: Number(magnitude.toFixed(3)),
					unit: "g"
				},
				environment: {
					temperature: Number(temperature.toFixed(1)),
					humidity: Number(humidity.toFixed(1)),
				},

				timestamp: new Date().toISOString(),
			};
		})();

	const message = new Message(
		JSON.stringify(telemetry)
	);

	try {

		await client.sendEvent(message);

		console.log(
			[
				`📤 Sent (${reason})`,
				`🌡️ ${telemetry.environment.temperature}°C`,
				`💧 ${telemetry.environment.humidity}%`,
				`🧭 ${telemetry.gps.latitude}, ${telemetry.gps.longitude}`,
				`📐 X:${telemetry.accelerometer.x}`,
				`Y:${telemetry.accelerometer.y}`,
				`Z:${telemetry.accelerometer.z}`,
				`|mag|:${telemetry.accelerometer.magnitude}`,
			].join(' | ')
		);

	} catch (error) {

		const errorMessage =
			error instanceof Error
				? error.message
				: 'Unknown error';

		console.error(
			'❌ Error sending telemetry:',
			errorMessage
		);
	}
}

/**
 * Register Cloud-to-Device (C2D) command handlers (Direct Methods)
 *
 * Allows the Expo app to control the simulated device:
 * - SetTelemetryInterval: Adjust reporting frequency (ms)
 * - simulateMovement: enables value changes/drift on the longitude and latitude variables
 * - setLocation: sets the longitude and latitude of the simulated device
 * - is_online: direct method interface required for the IoT device, checks if the device is online
 *
 * All commands send immediate telemetry update to reflect new state.
 */
function registerCommandHandlers(): void {

	// Command: checks if device is online
	client.onDeviceMethod(
		'is_online',
		async (request, response) => {

			response.send(
				200,
				{
					online: true,
					timestamp: new Date().toISOString()
				},
				(err) => {
					if (err) {
						console.error(err);
					}
				}
			);
		}
	);

	// Command: simulates movement for the GPS tracking
	client.onDeviceMethod(
		'simulateMovement',
		async (request, response) => {

			simulateMovement = !!request.payload?.enabled;

			response.send(
				200,
				{
					simulateMovement
				},
				(err) => {
					if (err) {
						console.error(err);
					}
				}
			);
		}
	);

	// Command: Allows users to set the location of the simulated device
	client.onDeviceMethod(
		'setLocation',
		async (request, response) => {

			const { lat, lon } = request.payload || {};

			if (
				typeof lat !== 'number' ||
				typeof lon !== 'number'
			) {
				response.send(
					400,
					{ error: 'Invalid coordinates' },
					() => { }
				);

				return;
			}

			latitude = lat;
			longitude = lon;

			response.send(
				200,
				{
					latitude,
					longitude
				},
				() => { }
			);

			await sendTelemetry(
				'location updated',
				false
			);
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

/**
 * Setup keyboard input for interactive telemetry simulation
 *
 * Controls:
 *  w/s -> move latitude north/south
 *  a/d -> move longitude west/east
 *
 *  i/k -> tilt X axis
 *  j/l -> tilt Y axis
 *  u/o -> tilt Z axis
 *
 *  t/g -> increase/decrease temperature
 *  h/y -> increase/decrease humidity
 *
 *  r -> reset accelerometer
 *  ? -> help
 *  q -> quit
 */
function setupKeyboardInput(): void {
	readline.emitKeypressEvents(process.stdin);

	if (process.stdin.isTTY) {
		process.stdin.setRawMode(true);
	}

	process.stdin.on('keypress', async (_, key) => {
		if (!key) return;

		switch (key.name) {

			// =========================
			// GPS CONTROLS
			// =========================

			case 'w':
				latitude += 0.0001;
				console.log(`\n🧭 Moving north -> ${latitude.toFixed(6)}`);
				await sendTelemetry('gps north', false);
				break;

			case 's':
				latitude -= 0.0001;
				console.log(`\n🧭 Moving south -> ${latitude.toFixed(6)}`);
				await sendTelemetry('gps south', false);
				break;

			case 'a':
				longitude -= 0.0001;
				console.log(`\n🧭 Moving west -> ${longitude.toFixed(6)}`);
				await sendTelemetry('gps west', false);
				break;

			case 'd':
				longitude += 0.0001;
				console.log(`\n🧭 Moving east -> ${longitude.toFixed(6)}`);
				await sendTelemetry('gps east', false);
				break;

			// =========================
			// ACCELEROMETER CONTROLS
			// =========================

			case 'i':
				accelX += 0.1;
				console.log(`\n📐 accelX = ${accelX.toFixed(2)}`);
				await sendTelemetry('accel x+', false);
				break;

			case 'k':
				accelX -= 0.1;
				console.log(`\n📐 accelX = ${accelX.toFixed(2)}`);
				await sendTelemetry('accel x-', false);
				break;

			case 'j':
				accelY -= 0.1;
				console.log(`\n📐 accelY = ${accelY.toFixed(2)}`);
				await sendTelemetry('accel y-', false);
				break;

			case 'l':
				accelY += 0.1;
				console.log(`\n📐 accelY = ${accelY.toFixed(2)}`);
				await sendTelemetry('accel y+', false);
				break;

			case 'u':
				accelZ -= 0.1;
				console.log(`\n📐 accelZ = ${accelZ.toFixed(2)}`);
				await sendTelemetry('accel z-', false);
				break;

			case 'o':
				accelZ += 0.1;
				console.log(`\n📐 accelZ = ${accelZ.toFixed(2)}`);
				await sendTelemetry('accel z+', false);
				break;

			case 'r':
				accelX = 0;
				accelY = 0;
				accelZ = 1;

				console.log('\n🔄 Accelerometer reset');
				await sendTelemetry('accel reset', false);
				break;

			// =========================
			// ENVIRONMENT CONTROLS
			// =========================

			case 't':
				temperature += 1;
				console.log(`\n🌡️ Temperature = ${temperature.toFixed(1)}°C`);
				await sendTelemetry('temp increase', false);
				break;

			case 'g':
				temperature -= 1;
				console.log(`\n🌡️ Temperature = ${temperature.toFixed(1)}°C`);
				await sendTelemetry('temp decrease', false);
				break;

			case 'h':
				humidity += 5;
				console.log(`\n💧 Humidity = ${humidity.toFixed(1)}%`);
				await sendTelemetry('humidity increase', false);
				break;

			case 'y':
				humidity -= 5;
				console.log(`\n💧 Humidity = ${humidity.toFixed(1)}%`);
				await sendTelemetry('humidity decrease', false);
				break;

			// =========================
			// HELP / QUIT
			// =========================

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
	console.log('⌨️  TRACKING SUBSYSTEM CONTROLS');
	console.log('═══════════════════════════════════════════');

	console.log('\n🧭 GPS');
	console.log('  w  - Move north');
	console.log('  s  - Move south');
	console.log('  a  - Move west');
	console.log('  d  - Move east');

	console.log('\n📐 Accelerometer');
	console.log('  i/k - Increase/decrease X');
	console.log('  j/l - Increase/decrease Y');
	console.log('  u/o - Increase/decrease Z');
	console.log('  r   - Reset orientation');

	console.log('\n🌡️ Environment');
	console.log('  t/g - Increase/decrease temperature');
	console.log('  h/y - Increase/decrease humidity');

	console.log('\n⚙️ General');
	console.log('  ?   - Show help');
	console.log('  q   - Quit simulator');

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
