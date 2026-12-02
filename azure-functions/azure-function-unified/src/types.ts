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

// STUDENT 1
export interface GPSTelemetry {
	latitude: number;
	longitude: number;
	fix: boolean;
	unit: string;
}

/**
 * Accelerometer payload
 */
export interface AccelerometerTelemetry {
	x: number;
	y: number;
	z: number;

	magnitude: number;
	unit: string;
}

/**
 * Environmental payload
 */
export interface EnvironmentTelemetry {
	temperature: number;
	humidity: number;
}

/**
 * Main tracking subsystem telemetry
 *
 * This structure mirrors:
 * - reTerminal telemetry
 * - simulator telemetry
 * - frontend expectations
 */
export interface TrackingTelemetry extends BaseTelemetry {

	/**
	 * Literal discriminator
	 */
	deviceId: 'tracking-device';

	gps: GPSTelemetry;

	accelerometer: AccelerometerTelemetry;

	environment: EnvironmentTelemetry;
}

// STUDENT 2
export interface PlantGrowthTelemetry extends BaseTelemetry {
	deviceId: 'plant-growth-device';
	timestamp: '';
	
	moisturePercent: number;
	temperature: number;

	coilOn: boolean;
	fanOn: boolean;
	lampOn: boolean;
	pumpOn: boolean;
}

// STUDENT 3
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
export type TelemetryReading = 
BaseTelemetry
| TrackingTelemetry
| PlantGrowthTelemetry
| SecurityTelemetry; // Replace with your union type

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
