/**
 * Device Configuration
 *
 * Each team member should configure their own device ID here.
 * This keeps device IDs organized and prevents conflicts.
 *
 * FOR MILESTONE 4:
 * - Each student uses their own Azure IoT Hub and device ID
 * - Update YOUR_DEVICE_ID below with your device from Azure Portal
 *
 * FOR MILESTONE 5:
 * - Team will merge into one Azure IoT Hub
 * - All three device IDs will be used together
 */

// TODO: Replace with YOUR device ID from Azure IoT Hub
export const MY_DEVICE_ID =
	process.env.EXPO_PUBLIC_DEVICE_ID || 'YOUR_DEVICE_ID_HERE';

/**
 * Team Device IDs (for Milestone 5 coordination)
 *
 * Each team member should add their device ID here so everyone knows
 * what devices exist in the system.
 */
export const TEAM_DEVICES = {
	// TODO: Student 1 - Add your device ID
	device1: 'tracking-device',

	// TODO: Student 2 - Add your device ID
	device2: 'plant-growth-device',

	// TODO: Student 3 - Add your device ID (if 3-person team)
	device3: 'security-device',
};

/**
 * Get display name for a device ID
 */
export function getDeviceName(deviceId: string): string {
	// TODO: Customize these names to match your actual devices
	const names: Record<string, string> = {
		[TEAM_DEVICES.device1]: 'Temperature Sensor',
		[TEAM_DEVICES.device2]: 'LED Controller',
		[TEAM_DEVICES.device3]: 'Motion Detector',
	};

	return names[deviceId] || deviceId;
}
