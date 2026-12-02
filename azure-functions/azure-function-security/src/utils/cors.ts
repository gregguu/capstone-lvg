import { HttpResponseInit } from '@azure/functions';

/**
 * CORS Headers for Azure Functions
 *
 * Allows Expo app to make cross-origin requests to the API.
 *
 * 🎓 LEARNING NOTE: CORS (Cross-Origin Resource Sharing)
 * Browsers block requests to different domains by default (security).
 * CORS headers tell browsers "this origin is allowed to access our API".
 *
 * In production, replace '*' with your specific domain:
 * 'Access-Control-Allow-Origin': 'https://your-app.com'
 */
export const CORS_HEADERS = {
	'Content-Type': 'application/json',
	'Access-Control-Allow-Origin': '*', // ⚠️ PRODUCTION: Replace with specific domain
	'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type, Authorization',
} as const;

/**
 * Create a successful CORS response
 *
 * @param body - Response body (will be JSON stringified)
 * @param status - HTTP status code (default: 200)
 * @returns HttpResponseInit with CORS headers
 *
 * @example
 * ```ts
 * return corsResponse({
 *   data: telemetry,
 *   timestamp: new Date().toISOString()
 * });
 * ```
 */
export function corsResponse(
	body: any,
	status: number = 200
): HttpResponseInit {
	return {
		status,
		headers: CORS_HEADERS,
		jsonBody: body,
	};
}

/**
 * Create an error CORS response with standardized format
 *
 * @param error - Error code (e.g., 'DEVICE_NOT_FOUND')
 * @param message - Human-readable error message
 * @param status - HTTP status code (default: 500)
 * @param details - Optional additional error context
 * @returns HttpResponseInit with error body and CORS headers
 *
 * @example
 * ```ts
 * return corsErrorResponse(
 *   'DEVICE_NOT_FOUND',
 *   'Device temp-sensor-01 not found',
 *   404
 * );
 * ```
 */
export function corsErrorResponse(
	error: string,
	message: string,
	status: number = 500,
	details?: any
): HttpResponseInit {
	return {
		status,
		headers: CORS_HEADERS,
		jsonBody: {
			error,
			message,
			...(details && { details }),
		},
	};
}

/**
 * Handle CORS preflight (OPTIONS) requests
 *
 * Browsers send OPTIONS requests before actual requests
 * to check if CORS is allowed.
 *
 * @returns 204 No Content with CORS headers
 *
 * @example
 * ```ts
 * if (request.method === 'OPTIONS') {
 *   return corsPreflightResponse();
 * }
 * ```
 */
export function corsPreflightResponse(): HttpResponseInit {
	return {
		status: 204,
		headers: CORS_HEADERS,
	};
}
