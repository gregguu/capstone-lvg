/**
 * API Response Types
 *
 * Standardized response formats for all API endpoints.
 * Consistent error handling makes it easier to display
 * meaningful messages to users.
 */

/**
 * Standard error response format
 * All errors should follow this structure for consistency
 */
export interface ApiError {
	/**
	 * Short error code (uppercase with underscores)
	 * Examples: 'DEVICE_NOT_FOUND', 'CONNECTION_FAILED', 'INVALID_COMMAND'
	 */
	error: string;

	/**
	 * Human-readable error message
	 * Should be clear enough to display directly to users
	 */
	message: string;

	/**
	 * Optional additional error context
	 * Stack traces, validation errors, etc. (dev mode only)
	 */
	details?: any;
}

/**
 * Standard success response format
 * Wraps data with metadata
 */
export interface ApiSuccess<T> {
	/**
	 * Response payload
	 */
	data: T;

	/**
	 * Server timestamp for the response
	 * Useful for debugging sync issues
	 */
	timestamp: string;
}

/**
 * Generic API response - either success or error
 * Use this as the return type for API functions
 *
 * Example:
 * ```ts
 * async function getData(): Promise<ApiResponse<MyData>> {
 *   try {
 *     const result = await fetch(...);
 *     return { data: result, timestamp: new Date().toISOString() };
 *   } catch (err) {
 *     return {
 *       error: 'FETCH_FAILED',
 *       message: err.message,
 *     };
 *   }
 * }
 * ```
 */
export type ApiResponse<T> = ApiSuccess<T> | ApiError;

/**
 * Type guard to check if response is an error
 *
 * Example:
 * ```ts
 * const response = await getData();
 * if (isApiError(response)) {
 *   alert(response.message);
 * } else {
 *   console.log(response.data);
 * }
 * ```
 */
export function isApiError(response: any): response is ApiError {
	return 'error' in response && typeof response.error === 'string';
}

/**
 * Type guard to check if response is successful
 */
export function isApiSuccess<T>(
	response: ApiResponse<T>
): response is ApiSuccess<T> {
	return 'data' in response;
}
