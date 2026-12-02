import { TelemetryResponse } from '../types/telemetry';
import { DeviceCommand, CommandResult } from '../types/commands';
import { API_CONFIG } from '../config/api';
import { TELEMETRY_CONFIG } from '../config/constants';

/**
 * Fetch telemetry data from Azure Function
 *
 * @returns Promise with telemetry response containing current and historical readings
 * @throws Error if the request fails or returns invalid data
 *
 * @example
 * ```ts
 * try {
 *   const data = await fetchTelemetry();
 *   console.log(`Current temp: ${data.current?.temperature}°C`);
 * } catch (error) {
 *   console.error('Failed to load telemetry:', error);
 * }
 * ```
 */
export async function fetchTelemetry(): Promise<TelemetryResponse> {
	const response = await fetch(`${API_CONFIG.BASE_URL}/telemetry`);

	if (!response.ok) {
		// Try to parse error response
		try {
			const errorData = await response.json();
			const errorMessage =
				errorData.message || errorData.error || response.statusText;
			throw new Error(`Failed to fetch telemetry: ${errorMessage}`);
		} catch {
			throw new Error(`Failed to fetch telemetry: ${response.statusText}`);
		}
	}

	const result = await response.json();
	// Unwrap standardized response format { data: {...}, timestamp: string }
	return result.data || result;
}

/**
 * Send a type-safe command to an IoT device
 *
 * Uses discriminated unions to ensure method and payload match.
 * TypeScript will validate that you're passing the correct payload
 * for each command type.
 *
 * @param deviceId - The device ID to send the command to
 * @param command - Typed command object with method and payload
 * @param timeout - Optional timeout in seconds (default from config)
 * @returns Promise with command result including status and device response
 * @throws Error if the command fails or device doesn't respond
 *
 * @example
 * ```ts
 * // Type-safe command - TypeScript validates payload structure
 * await sendCommand(deviceId, {
 *   method: 'SetLEDColor',
 *   payload: { color: 'blue' }
 * });
 *
 * // This would fail TypeScript compilation:
 * await sendCommand(deviceId, {
 *   method: 'SetLEDColor',
 *   payload: {} // Error: property 'color' is missing
 * });
 * ```
 */
export async function sendCommand(
	deviceId: string,
	command: DeviceCommand,
	timeout: number = TELEMETRY_CONFIG.COMMAND_TIMEOUT
): Promise<CommandResult> {
	const response = await fetch(
		`${API_CONFIG.BASE_URL}/devices/${deviceId}/command`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				method: command.method,
				payload: command.payload,
				timeout,
			}),
		}
	);

	if (!response.ok) {
		// Try to parse structured error response
		let errorMessage = `Failed to send command: ${response.statusText}`;
		try {
			const errorData = await response.json();
			// Use standardized error format if available
			errorMessage = errorData.message || errorData.error || errorMessage;
		} catch {
			// Ignore parsing errors, use default message
		}
		throw new Error(errorMessage);
	}

	// Parse and unwrap response
	const result = await response.json();
	// Unwrap standardized response format { data: {...}, timestamp: string }
	return result.data || result;
}
