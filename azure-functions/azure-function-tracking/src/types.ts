/**
 * ============================================================
 * TRACKING SUBSYSTEM TELEMETRY TYPES
 * ============================================================
 *
 * Shared between:
 * - Azure Functions backend
 * - Expo frontend
 * - Device simulator
 * - reTerminal backend
 *
 * IMPORTANT:
 * Keep this file synchronized across all services.
 * ============================================================
 */

/**
 * Base telemetry shared by ALL device payloads
 */
export interface BaseTelemetry {
	deviceId: string;
	timestamp: string;
}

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
	deviceId: 'tracking-subsystem-01';

	gps: GPSTelemetry;

	accelerometer: AccelerometerTelemetry;

	environment: EnvironmentTelemetry;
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
	| TrackingTelemetry;

/**
 * API response shape
 */
export interface TelemetryResponse {
	current: TelemetryReading | null;
	history: TelemetryReading[];
}

/**
 * Simple in-memory telemetry storage
 *
 * Used by Azure Function layer.
 */
export class TelemetryStore {

	private static readings: TelemetryReading[] = [];

	private static readonly MAX_READINGS = 50;

	static addReading(reading: TelemetryReading): void {

		this.readings.push(reading);

		// keep newest readings only
		if (this.readings.length > this.MAX_READINGS) {
			this.readings =
				this.readings.slice(-this.MAX_READINGS);
		}
	}

	static getReadings(): TelemetryReading[] {
		return [...this.readings];
	}

	static getCurrent(): TelemetryReading | null {

		if (this.readings.length === 0) {
			return null;
		}

		return this.readings[
			this.readings.length - 1
		];
	}

	static getHistory(): TelemetryReading[] {
		return this.getReadings();
	}

	/**
	 * Future helper:
	 * Get readings by device ID
	 */
	static getByDeviceId(
		deviceId: string
	): TelemetryReading[] {

		return this.readings.filter(
			(reading) => reading.deviceId === deviceId
		);
	}
}