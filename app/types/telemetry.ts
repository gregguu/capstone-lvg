/**
 * Telemetry Type Definitions
 *
 * INSTRUCTIONS FOR STUDENTS:
 * 1. Define your device's telemetry structure based on your 6P3 hardware
 * 2. Each team member adds their own interface extending BaseTelemetry
 * 3. Add your interface to the TelemetryReading union type
 * 4. Use discriminated unions with deviceId for type safety
 *
 * TEAM COORDINATION:
 * - Each student defines ONE interface for their device
 * - Don't modify other students' types without coordination
 * - Use deviceId to filter data for your device in your tab
 */

/**
 * Base telemetry fields - ALL devices must have these
 */
export interface BaseTelemetry {
	deviceId: string; // Device identifier from Azure IoT Hub
	timestamp: string; // ISO 8601 timestamp
}

/**
 * EXAMPLES - Uncomment and customize for your device
 *
 * Example 1: Temperature/Humidity Sensor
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
 * Example 3: Motion/Door Sensor
 */
// export interface SecurityTelemetry extends BaseTelemetry {
// 	deviceId: 'security-sensor-01';
// 	motionDetected: boolean;
// 	doorOpen: boolean;
// 	batteryLevel?: number; // Optional battery percentage
// }

/**
 * Example 4: Environmental Monitor
 */
// export interface EnvTelemetry extends BaseTelemetry {
// 	deviceId: 'env-monitor-01';
// 	co2Level: number;      // PPM
// 	vocLevel: number;      // PPB
// 	airQuality: 'good' | 'moderate' | 'poor';
// }

// TODO: Student 1 - Define your device telemetry interface here
// export interface Device1Telemetry extends BaseTelemetry {
// 	deviceId: 'YOUR-DEVICE-ID-HERE';
// 	// Add your sensor/actuator fields
// }

export interface PlantGrowthTelemetry extends BaseTelemetry {
	deviceId: string;
	timestamp: string;
	
	moisturePercent: number;
	temperature: number;

	coilOn: boolean;
	fanOn: boolean;
	lampOn: boolean;
	pumpOn: boolean;
}

// TODO: Student 3 - Define your device telemetry interface here (if 3-person team)
/**
 * GPS payload
 */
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

/**
 * Fingerprint scan result for security device (Greg)
 */
export interface FingerprintScan {
	matched: boolean;
	id: number | null;
	confidence: number | null;
	message: string;
}

/**
 * Fingerprint scan result for security device
 */
export interface FingerprintEnrollment {
	state: 'idle' | 'running' | 'success' | 'failed';
	fingerId: number | null;
	message: string;
}

/**
 * Security subsystem - servo lock, PIR motion, fingerprint (Greg)
 */
export interface SecurityTelemetry extends BaseTelemetry {
	/**
	 * Literal discriminator
	 */
	deviceId: 'security-device';
	doorLocked: boolean;
	motionDetected: boolean;
	lastFingerprint: FingerprintScan | null;

	enrolledIds: number[];
	enrollment: FingerprintEnrollment;
}

/**
 * Union for ALL telemetry types
 *
 * Expand later when additional subsystems exist:
 *
 * Example:
 * export type TelemetryReading =
 *   | TrackingTelemetry
 *   | SecurityTelemetry
 *   | GrowthTelemetry;
 */
export type TelemetryReading =
	PlantGrowthTelemetry
	| TrackingTelemetry
	| SecurityTelemetry;

/**
 * API response from Azure Function
 */
export interface TelemetryResponse {
	current: TelemetryReading | null;
	history: TelemetryReading[];
	count: number;
}

/**
 * Command result from IoT Hub
 */
export interface CommandResult {
	status: number;
	payload: any;
}
