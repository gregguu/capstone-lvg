/**
 * API Configuration
 *
 * Environment Variables:
 * - EXPO_PUBLIC_API_URL: Base URL for Azure Functions API
 *   Example: https://your-function-app.azurewebsites.net/api
 *   Local: http://localhost:7071/api (default)
 *
 * TODO: Update .env file with YOUR Azure Function URL
 */

export const API_CONFIG = {
	/**
	 * Base URL for the Azure Functions API
	 * Falls back to localhost for local development
	 */
	BASE_URL: process.env.EXPO_PUBLIC_API_URL || 'http://capstone-lvg-function-app-hpecfyd0bacndgeb.eastus2-01.azurewebsites.net/api',

	/**
	 * Azure Web PubSub hub name
	 * Must match the hub name in Azure Function
	 */
	WS_HUB: 'telemetry',
} as const;
