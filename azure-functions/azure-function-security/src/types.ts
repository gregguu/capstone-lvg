/**
 * Telemetry Type Definitions - AZURE FUNCTION SIDE
 *
 * CRITICAL: These types MUST match the types defined in your Expo app (app/types/telemetry.ts)
 *
 * TEAM COORDINATION STRATEGY:
 * 1. Each student defines their device telemetry interface based on their 6P3 hardware
 * 2. All interfaces MUST extend BaseTelemetry (deviceId + timestamp)
 * 3. Use deviceId as a literal type for type discrimination
 * 4. Add your interface to the TelemetryReading union type
 * 5. Coordinate with teammates before modifying shared types
 *
 * WORKFLOW:
 * - Define types here first (backend)
 * - Copy to app/types/telemetry.ts (frontend)
 * - Keep both files synchronized
 *
 * WHY THIS MATTERS:
 * - Event Hub listener receives data from ALL team devices
 * - TelemetryStore stores data for ALL devices in memory
 * - GET /api/telemetry returns ALL device data
 * - Expo app filters by deviceId in each tab
 */

/**
 * Base telemetry fields - ALL devices MUST have these
 */
export interface BaseTelemetry {
	deviceId: string;  // Device identifier from Azure IoT Hub
	timestamp: string; // ISO 8601 timestamp
}

/**
 * EXAMPLES - Uncomment and customize for your device
 *
 * Example 1: Temperature/Humidity Sensor with Fan Control
 */
// export interface TempSensorTelemetry extends BaseTelemetry {
// 	deviceId: 'temp-sensor-01'; // Literal type for discrimination
// 	temperature: number;  // In Celsius
// 	humidity: number;     // Percentage
// 	fanStatus?: 'on' | 'off'; // Optional actuator state
// }

/**
 * Example 2: LED Controller
 */
// export interface LEDTelemetry extends BaseTelemetry {
// 	deviceId: 'led-controller-01';
// 	color: string;        // Hex color code or name
// 	brightness: number;   // 0-100 percentage
// 	isOn: boolean;
// }

/**
 * Example 3: Motion/Door Security Sensor
 */
// export interface SecurityTelemetry extends BaseTelemetry {
// 	deviceId: 'security-sensor-01';
// 	motionDetected: boolean;
// 	doorOpen: boolean;
// 	batteryLevel?: number; // Optional battery percentage
// }

/**
 * Example 4: Environmental Air Quality Monitor
 */
// export interface EnvTelemetry extends BaseTelemetry {
// 	deviceId: 'env-monitor-01';
// 	co2Level: number;      // PPM
// 	vocLevel: number;      // PPB
// 	airQuality: 'good' | 'moderate' | 'poor';
// }

// TODO: Student 1 - Define your device telemetry interface here
// Fingerprint scan result for security device
export interface FingerprintScan {
	matched: boolean;
	id: number | null;
	confidence: number | null;
	message: string;
}
export interface SecurityTelemetry extends BaseTelemetry {
	deviceId: 'security-device';
	doorLocked: boolean;
	motionDetected: boolean;
	lastFingerprint: FingerprintScan | null;
}

// Copy the structure from your device simulator's generateTelemetry() function
// export interface Device1Telemetry extends BaseTelemetry {
// 	deviceId: 'YOUR-DEVICE-ID-HERE';
// 	// Add your sensor/actuator fields
// }

// TODO: Student 2 - Define your device telemetry interface here
// export interface Device2Telemetry extends BaseTelemetry {
// 	deviceId: 'YOUR-DEVICE-ID-HERE';
// 	// Add your sensor/actuator fields
// }

// TODO: Student 3 - Define your device telemetry interface here (if 3-person team)
// export interface Device3Telemetry extends BaseTelemetry {
// 	deviceId: 'YOUR-DEVICE-ID-HERE';
// 	// Add your sensor/actuator fields
// }

/**
 * Union of all device telemetry types
 *
 * TODO: Replace BaseTelemetry with your union type once interfaces are defined
 * Example: export type TelemetryReading = Device1Telemetry | Device2Telemetry | Device3Telemetry;
 *
 * Using discriminated unions provides:
 * - Type safety when filtering by deviceId
 * - Autocomplete for device-specific fields
 * - Compile-time error checking
 */
export type TelemetryReading = SecurityTelemetry; // Replace with your union type

/**
 * Response format for the API
 * No changes needed - works with any TelemetryReading type
 */
export interface TelemetryResponse {
	current: TelemetryReading | null;
	history: TelemetryReading[];
}

/**
 * In-memory storage for telemetry readings
 */
export class TelemetryStore {
	private static readings: TelemetryReading[] = [];
	private static readonly MAX_READINGS = 20;

	static addReading(reading: TelemetryReading): void {
		this.readings.push(reading);

		// Keep only the last 20 readings
		if (this.readings.length > this.MAX_READINGS) {
			this.readings = this.readings.slice(-this.MAX_READINGS);
		}
	}

	static getReadings(): TelemetryReading[] {
		return [...this.readings];
	}

	static getCurrent(): TelemetryReading | null {
		if (this.readings.length === 0) {
			return null;
		}
		return this.readings[this.readings.length - 1];
	}

	static getHistory(): TelemetryReading[] {
		return this.getReadings();
	}
}
