import {
	app,
	HttpRequest,
	HttpResponseInit,
	InvocationContext,
} from '@azure/functions';
import { Client } from 'azure-iothub';
import {
	corsResponse,
	corsErrorResponse,
	corsPreflightResponse,
} from '../utils/cors';

/**
 * Send a command (Direct Method) to an IoT device
 * POST /api/devices/{deviceId}/command
 *
 * IMPORTANT FOR TEAMS:
 * - Commands are routed to a SPECIFIC device using the deviceId parameter
 * - Each student should test commands using their own device ID
 * - The device simulator must implement matching command handlers
 * - Timeout default is 30 seconds (device must respond within this time)
 *
 * URL PARAMETER:
 * - {deviceId} - The Azure IoT Hub device ID (must match your simulator)
 *
 * REQUEST BODY:
 * - method: string - Command name (must match device's direct method handler)
 * - payload?: any - Optional data to send with command
 * - timeout?: number - Response timeout in seconds (default: 30)
 *
 * WORKFLOW:
 * 1. Expo app sends POST request with deviceId in URL
 * 2. Azure Function calls IoT Hub Service SDK
 * 3. IoT Hub routes command to specific device
 * 4. Device simulator executes command and returns result
 * 5. Azure Function returns result to Expo app
 *
 * @example
 * ```json
 * POST /api/devices/temp-sensor-01/command
 * {
 *   "method": "SetLEDColor",
 *   "payload": { "color": "blue" },
 *   "timeout": 30
 * }
 * ```
 *
 * @example Testing with curl
 * ```bash
 * curl -X POST http://localhost:7071/api/devices/YOUR-DEVICE-ID/command \
 *   -H "Content-Type: application/json" \
 *   -d '{"method":"TurnFanOn","payload":{}}'
 * ```
 */

app.http('sendCommand', {
	methods: ['POST', 'OPTIONS'],
	authLevel: 'anonymous',
	route: 'devices/{deviceId}/command',
	handler: async (
		request: HttpRequest,
		context: InvocationContext
	): Promise<HttpResponseInit> => {
		// Handle CORS preflight
		if (request.method === 'OPTIONS') {
			return corsPreflightResponse();
		}

		try {
			// Extract deviceId from URL path parameter
			// Example: /api/devices/temp-sensor-01/command → deviceId = 'temp-sensor-01'
			const deviceId = request.params.deviceId;

			if (!deviceId) {
				return corsErrorResponse(
					'DEVICE_ID_MISSING',
					'deviceId parameter is required',
					400
				);
			}

			// Parse request body
			const body = (await request.json()) as any;
			const {
				method,
				payload = {},
				timeout = 30,
			} = body as {
				method: string;
				payload?: any;
				timeout?: number;
			};

			if (!method) {
				return corsErrorResponse(
					'METHOD_NAME_MISSING',
					'method name is required in request body',
					400
				);
			}

			// Get IoT Hub connection string from environment
			const connectionString =
				process.env.IOT_HUB_SERVICE_CONNECTION_STRING;

			if (!connectionString) {
				context.error(
					'IOT_HUB_SERVICE_CONNECTION_STRING not configured'
				);
				return corsErrorResponse(
					'IOT_HUB_NOT_CONFIGURED',
					'IoT Hub service connection not configured',
					500
				);
			}

			// Create IoT Hub service client
			const serviceClient = Client.fromConnectionString(connectionString);

			// Invoke direct method on device
			const methodRequest = {
				methodName: method,
				payload: payload,
				responseTimeoutInSeconds: timeout,
				connectTimeoutInSeconds: 10,
			};

			context.log(
				`Invoking method "${method}" on device "${deviceId}" with payload:`,
				payload
			);

			const result = await serviceClient.invokeDeviceMethod(
				deviceId,
				methodRequest
			);

			context.log('Method invocation result:', result);

			// Parse result - azure-iothub returns {result: {status, payload}}
			const methodResult = result as any;

			return corsResponse({
				data: {
					status: methodResult.result?.status || methodResult.status,
					payload:
						methodResult.result?.payload || methodResult.payload,
				},
				timestamp: new Date().toISOString(),
			});
		} catch (error: any) {
			context.error('Error invoking device method:', error);

			return corsErrorResponse(
				'COMMAND_FAILED',
				'Failed to send command to device',
				500,
				error.message
			);
		}
	},
});
