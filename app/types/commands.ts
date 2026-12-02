/**
 * Device Command Types
 *
 * INSTRUCTIONS FOR STUDENTS:
 * 1. Define commands for YOUR device's actuators/controls
 * 2. Use discriminated unions for type safety (method + payload)
 * 3. Each team member adds their own command interfaces
 * 4. Add your commands to the DeviceCommand union type
 *
 * TEAM COORDINATION:
 * - Each student defines commands for their own device
 * - Don't modify other students' command types
 * - Method names should be unique across all devices
 *
 * 🎓 LEARNING NOTE: Discriminated Unions
 * Each command type has a unique 'method' field (discriminant).
 * TypeScript uses this to narrow the type and validate payloads.
 *
 * Example:
 * ```ts
 * const cmd: DeviceCommand = {
 *   method: 'SetLEDColor',
 *   payload: { color: 'red' }  // ✅ TypeScript validates this
 * };
 * ```
 */

/**
 * EXAMPLES - Uncomment and customize for your device
 *
 * Example 1: Fan Control (no payload needed)
 */
// export interface TurnFanOnCommand {
// 	method: 'TurnFanOn';
// 	payload: Record<string, never>; // Empty object
// }
//
// export interface TurnFanOffCommand {
// 	method: 'TurnFanOff';
// 	payload: Record<string, never>;
// }

/**
 * Example 2: LED Color Control (payload with color)
 */
// export interface SetLEDColorCommand {
// 	method: 'SetLEDColor';
// 	payload: {
// 		color: string; // Color name or hex code
// 	};
// }

/**
 * Example 3: Brightness Control (payload with number)
 */
// export interface SetBrightnessCommand {
// 	method: 'SetBrightness';
// 	payload: {
// 		level: number; // 0-100 percentage
// 	};
// }

/**
 * Example 4: Toggle Command (payload with boolean)
 */
// export interface ToggleLockCommand {
// 	method: 'ToggleLock';
// 	payload: {
// 		locked: boolean;
// 	};
// }

/**
 * Example 5: Complex Payload
 */
// export interface ConfigureAlarmCommand {
// 	method: 'ConfigureAlarm';
// 	payload: {
// 		enabled: boolean;
// 		sensitivity: 'low' | 'medium' | 'high';
// 		duration: number; // seconds
// 	};
// }

// TODO: Student 1 - Define your device commands here
// export interface Device1Command1 {
// 	method: 'YourMethodName';
// 	payload: {
// 		// Your payload fields
// 	};
// }

// TODO: Student 2 - Define your device commands here
// export interface Device2Command1 {
// 	method: 'YourMethodName';
// 	payload: {
// 		// Your payload fields
// 	};
// }

// Student 3 (Greg) - Security subsystem commands
export interface LockDoorCommand {
	method: 'LockDoor';
	payload: Record<string, never>;
}

export interface UnlockDoorCommand {
	method: 'UnlockDoor';
	payload: Record<string, never>;
}

// Demo: trigger motion sensor remotely
export interface TriggerMotionCommand {
	method: 'TriggerMotion';
	payload: Record<string, never>;
}

// Demo: simulate a fingerprint scan (match or no match)
export interface SimulateFingerprintCommand {
	method: 'SimulateFingerprint';
	payload: {
		matched: boolean;
	};
}

export interface EnrollFingerprintCommand {
	method: 'EnrollFingerprint';
	payload: {
		fingerId: number; // 1-127
	};
}

// remove an enrolled fingerprint by ID
export interface DeleteFingerprintCommand {
	method: 'DeleteFingerprint';
	payload: {
		fingerId: number;
	};
}

// abort an in-progress enrollment
export interface CancelEnrollmentCommand {
	method: 'CancelEnrollment';
	payload: Record<string, never>;
}

// Student 2 - Plant Growth Monitor commands
export interface RebootPlantGrowthDeviceCommand {
	method: 'reboot';
	payload: {};
}

export interface SendPlantGrowthConfigCommand {
	method: 'config';
	payload: {
		startHour: number;
        endHour: number;
        minTemp: number;
        maxTemp: number;
        minMoisture: number;
        maxMoisture: number;
        manualOverride: false;
	};
}

export interface GetPlantGrowthConfigCommand {
	method: 'getConfig';
	payload: {};
}

export interface SwitchPlantGrowthTelemetryModeCommand {
	method: 'switchTelemetryMode';
	payload: {
		mode: 'normal' | 'fast' | 'turbo';
	};
}

export interface PlantGrowthActuatorCommand {
	method: 'control_actuator';
	payload: {
		action: 'FAN' | 'HEATING_COIL' | 'UV_LAMP' | 'WATER_PUMP';
		value: '1' | '0';
	};
}

/**
 * Union type of all possible device commands
 *
 * TODO: Add your command interfaces to this union
 * Example: export type DeviceCommand = Device1Command1 | Device1Command2 | Device2Command1;
 */
export type DeviceCommand = {
	method: string;
	payload: Record<string, any>;
}; // Replace with your union type

/**
 * Result from sending a command to a device
 */
export interface CommandResult {
	/** HTTP status code from device response */
	status: number;
	/** Payload returned by the device */
	payload: {
		message?: string;
		error?: string;
		[key: string]: any;
	};
}
export type CommandPayload<T extends CommandMethod> = Extract<
	DeviceCommand,
	{ method: T }
>['payload'];
