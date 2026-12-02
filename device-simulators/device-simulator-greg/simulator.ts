/**
 * 🔒 SECURITY SUBSYSTEM SIMULATOR
 *
 * Mocks the reTerminal security device with:
 * - Servo motor (door lock/unlock)
 * - PIR motion sensor
 * - Fingerprint sensor (match/no-match with ID + confidence)
 * - Fingerprint enrollment (multi-step flow)
 * - Auto-unlock-then-relock on successful fingerprint match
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
 *ss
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

// Most recent fingerprint scan result (mirrors my Python FingerprintSensor output)
interface FingerprintScan {
	matched: boolean;
	id: number | null;
	confidence: number | null;
	message: string;
}

// Enrollment state (mirrors the reterminal's enroll_status)
interface FingerprintEnrollment {
	state: 'idle' | 'running' | 'success' | 'failed';
	fingerId: number | null;
	message: string;
}

interface Telemetry {
	deviceId: 'security-device';
	timestamp: string;
	doorLocked: boolean;
	motionDetected: boolean;
	lastFingerprint: FingerprintScan | null;
	enrolledIds: number[];
	enrollment: FingerprintEnrollment;
}

// How long the door stays unlocked after a successful fingerprint match
const AUTO_RELOCK_MS = 5000;

// ============================================================================
// TODO: CUSTOMIZE - Device State Variables
// Replace these with YOUR device's sensors and actuators
// Examples: motorSpeed, lightIntensity, doorLocked, alarmEnabled, batteryLevel, etc.
// ============================================================================
// Device state (simulated actuators and sensors)
let doorLocked = true; // Servo state (true = locked, false = unlocked)
let motionDetected = false; // PIR motion sensor
let lastFingerprint: FingerprintScan | null = null; // Most recent scan

// Fingerprint enrollment state (in-memory, mirrors the reterminal sensor's storage)
let enrolledIds: number[] = []; // Currently enrolled finger IDs
let enrollment: FingerprintEnrollment = {
	state: 'idle',
	fingerId: null,
	message: '',
};
let enrollmentTimer: NodeJS.Timeout | null = null;

// Auto-relock timer — keep a reference so a second match doesn't double-schedule
let autoRelockTimer: NodeJS.Timeout | null = null;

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
 * Generate the current security telemetry snapshot.
 *
 * Unlike a temperature sensor, security data doesn't drift over time —
 * it changes in response to events (fingerprint scans, motion, lock commands).
 * So this just returns the current state without simulated noise.
 *
 * @returns Telemetry object with current actuator/sensor states
 */
function generateTelemetry(): Telemetry {
	return {
		deviceId: 'security-device',
		timestamp: new Date().toISOString(),
		doorLocked,
		motionDetected,
		lastFingerprint,
		enrolledIds: [...enrolledIds].sort((a, b) => a - b),
		enrollment: { ...enrollment },
	};
}

/**
 * Send telemetry message to IoT Hub
 *
 * Sends the current state snapshot. Motion sensor auto-resets after a delay
 * to mimic PIR cooldown behaviour.
 *
 * @param reason - Why telemetry is being sent (for logging)
 *
 * @example
 * ```ts
 * // Scheduled reading
 * await sendTelemetry('scheduled');
 *
 * // Command response
 * await sendTelemetry('command: UnlockDoor');
 * ```
 */
async function sendTelemetry(reason: string = 'scheduled'): Promise<void> {
	const telemetry = generateTelemetry();
	const message = new Message(JSON.stringify(telemetry));

	try {
		await client.sendEvent(message);
		const eventInfo = [];
		if (motionDetected) eventInfo.push('🚶 Motion');
		if (!doorLocked) eventInfo.push('🔓 Unlocked');
		if (lastFingerprint?.matched)
			eventInfo.push(`✅ FP#${lastFingerprint.id}`);
		const events = eventInfo.length > 0 ? ` [${eventInfo.join(', ')}]` : '';

		console.log(
			`📤 Sent (${reason}): door=${doorLocked ? 'locked' : 'unlocked'}, motion=${motionDetected}${events}`
		);

		// Auto-reset motion sensor after sending (PIR cools down ~2s)
		if (motionDetected) {
			setTimeout(async () => {
				motionDetected = false;
				console.log('   Motion sensor reset - sending update...');
				await sendTelemetry('motion cleared');
			}, 2000);
		}
	} catch (error) {
		const errorMessage =
			error instanceof Error ? error.message : 'Unknown error';
		console.error('❌ Error sending message:', errorMessage);
	}
}

/**
 * Auto-unlock the door, wait, then auto-relock.
 *
 * Called whenever a successful fingerprint match happens (via direct method
 * or keyboard shortcut). If the door is already in the middle of an auto-unlock
 * cycle, the existing timer is cancelled and a new one starts — that way
 * scanning the same finger twice extends the unlock window instead of double-locking.
 */
async function scheduleAutoRelock(reason: string): Promise<void> {
	// Cancel any prior auto-relock so we don't double-fire
	if (autoRelockTimer) {
		clearTimeout(autoRelockTimer);
		autoRelockTimer = null;
	}

	doorLocked = false;
	console.log(
		`🔓 Auto-unlocking for ${AUTO_RELOCK_MS / 1000}s (${reason})`
	);
	await sendTelemetry(`auto-unlock: ${reason}`);

	autoRelockTimer = setTimeout(async () => {
		doorLocked = true;
		autoRelockTimer = null;
		console.log('🔒 Auto-relocking after timeout');
		await sendTelemetry('auto-relock after timeout');
	}, AUTO_RELOCK_MS);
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
// 3. Send immediate telemetry update using: await sendTelemetry('command: YourCommand')
// ============================================================================
/**
 * Register Cloud-to-Device (C2D) command handlers (Direct Methods)
 *
 * Allows the Expo app to control the simulated security device:
 * - LockDoor/UnlockDoor: Drive the servo motor
 * - TriggerMotion: Demo command that fires the PIR sensor
 * - SimulateFingerprint: Demo command that fakes a fingerprint scan
 * - EnrollFingerprint/DeleteFingerprint/CancelEnrollment: Manage enrolled fingers
 * - SetTelemetryInterval: Adjust reporting frequency (ms)
 *
 * All commands send immediate telemetry update to reflect new state.
 */
function registerCommandHandlers(): void {
	// Command: Lock the door (servo to -1 in physical hardware)
	client.onDeviceMethod(
		'LockDoor',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log('🎛️  Command received: LockDoor');

			// Cancel any pending auto-relock since the user manually locked
			if (autoRelockTimer) {
				clearTimeout(autoRelockTimer);
				autoRelockTimer = null;
			}

			doorLocked = true;

			response.send(
				200,
				{ message: 'Door locked', doorLocked },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			// Send telemetry immediately to update app UI
			await sendTelemetry('command: LockDoor');
		}
	);

	// Command: Unlock the door (servo to +1 in physical hardware)
	client.onDeviceMethod(
		'UnlockDoor',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log('🎛️  Command received: UnlockDoor');

			// Cancel any pending auto-relock — user manually unlocked, stay unlocked
			if (autoRelockTimer) {
				clearTimeout(autoRelockTimer);
				autoRelockTimer = null;
			}

			doorLocked = false;

			response.send(
				200,
				{ message: 'Door unlocked', doorLocked },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			// Send telemetry immediately to update app UI
			await sendTelemetry('command: UnlockDoor');
		}
	);

	// Demo command: Trigger motion sensor (for cloud-controlled demos)
	client.onDeviceMethod(
		'TriggerMotion',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log('🎛️  Command received: TriggerMotion');
			motionDetected = true;

			response.send(
				200,
				{ message: 'Motion triggered', motionDetected },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			await sendTelemetry('command: TriggerMotion');
		}
	);

	// Demo command: Simulate a fingerprint scan (match or no match)
	// On match, kicks off the auto-unlock-then-relock cycle
	client.onDeviceMethod(
		'SimulateFingerprint',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			const { matched } = request.payload || {};
			console.log(
				`🎛️  Command received: SimulateFingerprint (matched=${matched})`
			);

			if (typeof matched !== 'boolean') {
				response.send(400, {
					error: 'matched (boolean) required',
				});
				return;
			}

			if (matched) {
				lastFingerprint = {
					matched: true,
					id: Math.floor(Math.random() * 5) + 1,
					confidence: Math.floor(Math.random() * 100) + 100,
					message: 'Match found',
				};
			} else {
				lastFingerprint = {
					matched: false,
					id: null,
					confidence: null,
					message: 'No match found',
				};
			}

			response.send(
				200,
				{ message: 'Fingerprint simulated', lastFingerprint },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);

			await sendTelemetry(`command: SimulateFingerprint(${matched})`);

			// Auto-unlock on a successful match
			if (matched) {
				await scheduleAutoRelock(
					`fingerprint match (id=${lastFingerprint?.id})`
				);
			}
		}
	);

	// Owner command: enroll a new fingerprint by ID (1-127)
	// Simulates the multi-step enrollment flow that the real R503/R307 sensor does
	client.onDeviceMethod(
		'EnrollFingerprint',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			const { fingerId } = request.payload || {};
			console.log(
				`🎛️  Command received: EnrollFingerprint (id=${fingerId})`
			);

			if (
				typeof fingerId !== 'number' ||
				fingerId < 1 ||
				fingerId > 127 ||
				!Number.isInteger(fingerId)
			) {
				response.send(400, {
					error: 'fingerId must be an integer between 1 and 127',
				});
				return;
			}

			if (enrollment.state === 'running') {
				response.send(409, {
					error: 'Enrollment already in progress',
					fingerId: enrollment.fingerId,
				});
				return;
			}

			if (enrolledIds.includes(fingerId)) {
				response.send(409, {
					error: `ID ${fingerId} is already enrolled. Delete it first.`,
				});
				return;
			}

			// Kick off the simulated enrollment flow
			enrollment = {
				state: 'running',
				fingerId,
				message: 'Place finger on sensor...',
			};
			await sendTelemetry(`enroll start id=${fingerId}`);

			// Step 1 — first scan (after ~2s)
			enrollmentTimer = setTimeout(async () => {
				if (enrollment.state !== 'running') return;
				enrollment = {
					...enrollment,
					message: 'Remove finger and place it again...',
				};
				await sendTelemetry(`enroll step1 id=${fingerId}`);

				// Step 2 — second scan (after another ~2s)
				enrollmentTimer = setTimeout(async () => {
					if (enrollment.state !== 'running') return;
					enrollment = {
						...enrollment,
						message: 'Creating template...',
					};
					await sendTelemetry(`enroll step2 id=${fingerId}`);

					// Step 3 — success (after ~2s more). The simulator always succeeds; on the real reterminal this can fail.
					enrollmentTimer = setTimeout(async () => {
						if (enrollment.state !== 'running') return;
						enrolledIds.push(fingerId);
						enrollment = {
							state: 'success',
							fingerId,
							message: `Enrolled ID ${fingerId} successfully!`,
						};
						console.log(
							`✅ Simulated enrollment complete for ID ${fingerId}`
						);
						await sendTelemetry(`enroll done id=${fingerId}`);

						// Auto-clear status after 5s so the UI returns to idle
						setTimeout(async () => {
							if (
								enrollment.state === 'success' &&
								enrollment.fingerId === fingerId
							) {
								enrollment = {
									state: 'idle',
									fingerId: null,
									message: '',
								};
								await sendTelemetry('enroll idle');
							}
						}, 5000);
					}, 2000);
				}, 2000);
			}, 2000);

			response.send(
				200,
				{
					message: 'Enrollment started',
					fingerId,
				},
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);
		}
	);

	client.onDeviceMethod(
		'CancelEnrollment',
		async (
			_request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			console.log('🎛️  Command received: CancelEnrollment');

			if (enrollment.state !== 'running') {
				response.send(400, {
					error: 'No enrollment in progress',
				});
				return;
			}

			if (enrollmentTimer) {
				clearTimeout(enrollmentTimer);
				enrollmentTimer = null;
			}

			const cancelledId = enrollment.fingerId;
			enrollment = {
				state: 'failed',
				fingerId: cancelledId,
				message: 'Enrollment cancelled.',
			};
			await sendTelemetry(`enroll cancelled id=${cancelledId}`);

			// Auto-clear after 3s
			setTimeout(async () => {
				if (
					enrollment.state === 'failed' &&
					enrollment.message === 'Enrollment cancelled.'
				) {
					enrollment = {
						state: 'idle',
						fingerId: null,
						message: '',
					};
					await sendTelemetry('enroll idle');
				}
			}, 3000);

			response.send(
				200,
				{ message: 'Enrollment cancelled', fingerId: cancelledId },
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
			);
		}
	);

	// Owner command: delete an enrolled fingerprint by ID
	client.onDeviceMethod(
		'DeleteFingerprint',
		async (
			request: DeviceMethodRequest,
			response: DeviceMethodResponse
		) => {
			const { fingerId } = request.payload || {};
			console.log(
				`🎛️  Command received: DeleteFingerprint (id=${fingerId})`
			);

			if (typeof fingerId !== 'number' || !Number.isInteger(fingerId)) {
				response.send(400, {
					error: 'fingerId (integer) required',
				});
				return;
			}

			if (!enrolledIds.includes(fingerId)) {
				response.send(404, {
					error: `ID ${fingerId} is not enrolled`,
				});
				return;
			}

			enrolledIds = enrolledIds.filter((id) => id !== fingerId);
			console.log(`🗑️  Deleted fingerprint ID ${fingerId}`);

			await sendTelemetry(`delete id=${fingerId}`);

			response.send(
				200,
				{
					message: `Deleted fingerprint ID ${fingerId}`,
					fingerId,
					enrolledIds: [...enrolledIds].sort((a, b) => a - b),
				},
				(err) => {
					if (err)
						console.error('❌ Error sending method response:', err);
				}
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
				() => sendTelemetry('scheduled'),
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

function setupKeyboardInput(): void {
	readline.emitKeypressEvents(process.stdin);

	if (process.stdin.isTTY) {
		process.stdin.setRawMode(true);
	}

	process.stdin.on('keypress', async (str, key) => {
		if (!key) return;

		switch (key.name) {
			case 'f':
				// Successful fingerprint scan — triggers auto-unlock
				lastFingerprint = {
					matched: true,
					id: Math.floor(Math.random() * 5) + 1,
					confidence: Math.floor(Math.random() * 100) + 100,
					message: 'Match found',
				};
				console.log(
					`\n✅ Fingerprint match! ID: ${lastFingerprint.id}, Confidence: ${lastFingerprint.confidence}`
				);
				await sendTelemetry('fingerprint match');
				await scheduleAutoRelock(
					`fingerprint match (id=${lastFingerprint.id})`
				);
				break;

			case 'n':
				// Failed fingerprint scan
				lastFingerprint = {
					matched: false,
					id: null,
					confidence: null,
					message: 'No match found',
				};
				console.log('\n❌ Fingerprint scanned: no match');
				await sendTelemetry('fingerprint no match');
				break;

			case 'm':
				console.log(
					'\n🚶 Motion detected! Sending immediate telemetry...'
				);
				motionDetected = true;
				await sendTelemetry('motion event');
				break;

			case 'l':
				// Manual lock toggle cancels any pending auto-relock
				if (autoRelockTimer) {
					clearTimeout(autoRelockTimer);
					autoRelockTimer = null;
				}
				doorLocked = !doorLocked;
				console.log(
					`\n🔒 Door ${doorLocked ? 'locked' : 'unlocked'} (manual)! Sending immediate telemetry...`
				);
				await sendTelemetry('manual lock toggle');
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
	console.log('  f  - Fingerprint match (triggers auto-unlock for 5s)');
	console.log('  n  - Fingerprint no match (sends immediately)');
	console.log('  m  - Trigger motion sensor (sends immediately)');
	console.log('  l  - Toggle door lock manually (sends immediately)');
	console.log('  h  - Show this help');
	console.log('  q  - Quit simulator');
	console.log('═══════════════════════════════════════════\n');
}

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
		console.log(
			`🔓 Auto-relock after fingerprint match: ${AUTO_RELOCK_MS / 1000}s`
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

async function cleanup(signal: string): Promise<void> {
	console.log(`\n\n👋 Received ${signal}, shutting down device simulator...`);

	try {
		// Clear any pending timers
		if (autoRelockTimer) {
			clearTimeout(autoRelockTimer);
		}
		if (enrollmentTimer) {
			clearTimeout(enrollmentTimer);
		}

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