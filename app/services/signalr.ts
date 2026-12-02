import { TelemetryReading } from '../types/telemetry';
import { API_CONFIG } from '../config/api';
import { WEBSOCKET_CONFIG } from '../config/constants';

/**
 * SignalR Service (Azure Web PubSub WebSocket Client)
 *
 * Manages real-time telemetry updates via native WebSocket protocol.
 * Handles connection, reconnection, and message parsing automatically.
 *
 * 🎓 LEARNING NOTE: Why WebSocket?
 * HTTP is request-response (pull). WebSocket is bidirectional (push).
 * For real-time IoT data, push is more efficient:
 * - Lower latency (< 100ms vs 5s polling)
 * - Lower battery usage (no repeated requests)
 * - Lower network traffic (only sends when data changes)
 *
 * @example
 * ```ts
 * // Start connection and handle incoming telemetry
 * await signalRService.start((reading) => {
 *   console.log(`New reading: ${reading.temperature}°C`);
 * });
 *
 * // Later, clean up connection
 * await signalRService.stop();
 * ```
 */
export class SignalRService {
 private ws: WebSocket | null = null;
 private onTelemetryCallback: ((reading: TelemetryReading) => void) | null =
  null;
 private reconnectAttempts = 0;
 private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
 private isIntentionallyClosed = false;

 /**
  * Parse incoming WebSocket message from Azure Web PubSub
  *
  * Web PubSub wraps messages in an envelope with metadata.
  * This function extracts the actual telemetry data.
  *
  * @param data - Raw message string from WebSocket
  * @returns Parsed telemetry reading or null if invalid
  */
 private parseWebSocketMessage(data: string): TelemetryReading | null {
  try {
   const message = JSON.parse(data);

   // Azure Web PubSub wraps messages in envelope format
   // See: https://learn.microsoft.com/en-us/azure/azure-web-pubsub/reference-json-webpubsub-subprotocol
   if (message.type === 'message' && message.dataType === 'json') {
    const payload = message.data;
    if (payload.type === 'telemetry') {
     return payload.data; // Return telemetry reading
    }
   }

   // Direct format (fallback for testing)
   if (message.type === 'telemetry' && message.data) {
    return message.data;
   }

   // Unknown message format
   console.log('⚠️ Unknown message format:', message.type);
   return null;
  } catch (error) {
   console.warn('Failed to parse WebSocket message:', error);
   return null;
  }
 }

 /**
  * Calculate exponential backoff delay for reconnection
  *
  * Formula: delay = min(BASE_DELAY * 2^attempt, MAX_DELAY)
  *
  * @param attempt - Current reconnection attempt number
  * @returns Delay in milliseconds
  */
 private calculateReconnectDelay(attempt: number): number {
  const delay = Math.min(
   WEBSOCKET_CONFIG.RECONNECT_BASE_DELAY * Math.pow(2, attempt),
   WEBSOCKET_CONFIG.RECONNECT_MAX_DELAY
  );
  return delay;
 }

 private scheduleReconnect(): void {
  if (this.isIntentionallyClosed) return;

  if (this.reconnectAttempts >= WEBSOCKET_CONFIG.MAX_RECONNECT_ATTEMPTS) {
   console.warn(
    '⚠️ Max reconnection attempts reached. Please refresh the app.'
   );
   return;
  }

  this.reconnectAttempts++;
  const delay = this.calculateReconnectDelay(this.reconnectAttempts);

  console.log(
   `🔄 Reconnecting in ${delay / 1000}s (attempt ${this.reconnectAttempts}/${WEBSOCKET_CONFIG.MAX_RECONNECT_ATTEMPTS})...`
  );

  this.reconnectTimeout = setTimeout(() => {
   if (this.onTelemetryCallback && !this.isIntentionallyClosed) {
    this.start(this.onTelemetryCallback).catch((err) => {
     console.warn(
      `⚠️ Reconnect failed: ${err.message ?? err}`
     );
    });
   }
  }, delay);
 }

 /**
  * Initialize WebSocket connection via Azure Web PubSub
  *
  * @param onTelemetry - Callback function to handle incoming telemetry
  * @throws Error if negotiation fails or connection cannot be established
  */
 async start(
  onTelemetry: (reading: TelemetryReading) => void
 ): Promise<void> {
  if (this.ws && this.ws.readyState === WebSocket.OPEN) {
   console.log('WebSocket already connected');
   return;
  }

  this.onTelemetryCallback = onTelemetry;
  this.isIntentionallyClosed = false;

  try {
   // Get connection URL with token from negotiate endpoint
   const response = await fetch(`${API_CONFIG.BASE_URL}/negotiate`, {
    method: 'POST',
   });

   if (!response.ok) {
    // Try to parse error details
    try {
     const errorData = await response.json();
     const errorMessage =
      errorData.message ||
      errorData.error ||
      `Failed to negotiate connection: ${response.status}`;
     throw new Error(errorMessage);
    } catch {
     throw new Error(
      `Failed to negotiate connection: ${response.status}`
     );
    }
   }

   const result = await response.json();
   // Unwrap standardized response format { data: { url }, timestamp }
   const url = result.data?.url || result.url;

   if (!url) {
    throw new Error('No WebSocket URL returned from negotiate endpoint');
   }

   console.log('Connecting to Web PubSub...');

   // Create native WebSocket connection
   this.ws = new WebSocket(url);

   this.ws.onopen = () => {
    console.log('✅ WebSocket connected successfully');
    this.reconnectAttempts = 0;
   };

   this.ws.onmessage = (event) => {
    // Log raw message for debugging
    console.log('📨 Raw WebSocket message:', event.data);

    const telemetry = this.parseWebSocketMessage(event.data);

    if (telemetry && this.onTelemetryCallback) {
     console.log(
      '📡 Received telemetry:',
      telemetry
     );
     this.onTelemetryCallback(telemetry);
    }
   };

   // Use warn (not error) so it doesn't trigger Expo's red dev overlay.
   // Reconnection is handled by onclose below.
   this.ws.onerror = () => {
    console.warn(
     `⚠️ WebSocket error (state=${this.ws?.readyState}, will attempt reconnect)`
    );
   };

   this.ws.onclose = (event) => {
    console.log(
     `WebSocket closed: ${event.code} - ${event.reason || 'No reason provided'}`
    );

    // Attempt reconnection if not intentionally closed
    if (!this.isIntentionallyClosed) {
     this.scheduleReconnect();
    }
   };
  } catch (error) {
   // Warn (not error/throw) so we don't trigger Expo's red overlay
   // when the network is offline. Schedule a retry instead.
   const errorMessage =
    error instanceof Error ? error.message : 'Unknown error';
   console.warn(`⚠️ Failed to start WebSocket: ${errorMessage}`);

   if (!this.isIntentionallyClosed) {
    this.scheduleReconnect();
   }
  }
 }

 /**
  * Stop WebSocket connection gracefully
  *
  * Cancels any pending reconnection attempts and closes the socket.
  * Safe to call even if not connected.
  */
 async stop(): Promise<void> {
  this.isIntentionallyClosed = true;

  if (this.reconnectTimeout) {
   clearTimeout(this.reconnectTimeout);
   this.reconnectTimeout = null;
  }

  if (this.ws) {
   this.ws.close();
   this.ws = null;
  }

  this.onTelemetryCallback = null;
  this.reconnectAttempts = 0;
  console.log('WebSocket disconnected');
 }

 /**
  * Check if WebSocket is currently connected
  *
  * @returns true if connected, false otherwise
  */
 isConnected(): boolean {
  return this.ws?.readyState === WebSocket.OPEN;
 }

 /**
  * Get current WebSocket connection state
  *
  * @returns WebSocket.CONNECTING (0), OPEN (1), CLOSING (2), CLOSED (3), or null if no socket
  */
 getState(): number | null {
  return this.ws?.readyState ?? null;
 }
}

// Singleton instance - use this throughout the app
export const signalRService = new SignalRService();
 