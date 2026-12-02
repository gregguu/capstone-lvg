/**
 * Application Constants
 *
 * Centralized configuration values used throughout the app.
 * Extracting these makes the codebase more maintainable and
 * makes it easier to adjust behavior without hunting through files.
 */

/**
 * Telemetry display and storage configuration
 */
export const TELEMETRY_CONFIG = {
	/**
	 * Maximum number of telemetry readings to keep in memory
	 * Keeps last N readings to prevent memory growth
	 */
	MAX_HISTORY: 20,

	/**
	 * Number of data points to display on the chart
	 * Fewer points = cleaner visualization
	 */
	CHART_DISPLAY_POINTS: 10,

	/**
	 * Default timeout (seconds) for device command responses
	 * IoT devices should respond within this window
	 */
	COMMAND_TIMEOUT: 30,

	/**
	 * Polling interval (ms) when WebSocket is unavailable
	 * Only used as fallback - live updates are preferred
	 */
	FALLBACK_POLL_INTERVAL: 5000,
} as const;

/**
 * WebSocket connection configuration
 *
 * 🎓 LEARNING NOTE: Exponential Backoff
 * When reconnecting after failure, we increase delay between attempts.
 * This prevents overwhelming the server and gives it time to recover.
 * Formula: delay = min(BASE_DELAY * 2^attempt, MAX_DELAY)
 */
export const WEBSOCKET_CONFIG = {
	/**
	 * Maximum number of reconnection attempts before giving up
	 */
	MAX_RECONNECT_ATTEMPTS: 5,

	/**
	 * Base delay (ms) for first reconnection attempt
	 * Subsequent attempts use exponential backoff
	 */
	RECONNECT_BASE_DELAY: 1000,

	/**
	 * Maximum delay (ms) between reconnection attempts
	 * Caps exponential growth to prevent infinite waits
	 */
	RECONNECT_MAX_DELAY: 30000,

	/**
	 * WebSocket ready states for debugging
	 */
	READY_STATE: {
		CONNECTING: 0,
		OPEN: 1,
		CLOSING: 2,
		CLOSED: 3,
	},
} as const;

/**
 * UI Configuration
 */
export const UI_CONFIG = {
	/**
	 * Decimal places for temperature display
	 */
	TEMPERATURE_DECIMALS: 1,

	/**
	 * Decimal places for humidity display
	 */
	HUMIDITY_DECIMALS: 1,

	/**
	 * Chart dimensions
	 */
	CHART_WIDTH: 'screen', // Uses screen width dynamically

	/**
	 * Chart height in pixels
	 */
	CHART_HEIGHT: 220,
} as const;
