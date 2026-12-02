import {
  app,
  HttpRequest,
  HttpResponseInit,
  InvocationContext,
} from "@azure/functions";
import { TelemetryStore } from "../types";
import { startEventHubListener } from "../eventHubListener";
import {
  corsResponse,
  corsErrorResponse,
  corsPreflightResponse,
} from "../utils/cors";

// Start listening to Event Hub when the function app starts
let listenerStarted = false;

/**
 * GET /api/telemetry
 *
 * Returns telemetry data for ALL team devices from in-memory store.
 * Event Hub listener is started on first request (warm start).
 *
 * IMPORTANT FOR TEAMS:
 * - This endpoint returns data from ALL devices (not filtered by deviceId)
 * - The Expo app receives all readings and filters by deviceId in each tab
 * - TelemetryStore keeps the last 20 readings across ALL devices
 * - If you need device-specific filtering, do it in your Expo app
 *
 * RESPONSE STRUCTURE:
 * {
 *   data: {
 *     current: TelemetryReading | null,  // Most recent reading from ANY device
 *     history: TelemetryReading[],       // Last 20 readings from ALL devices
 *     count: number                       // Total readings in history
 *   },
 *   timestamp: string
 * }
 *
 * @returns JSON response with current reading, history array, and count
 */
export async function getTelemetry(
  request: HttpRequest,
  context: InvocationContext
): Promise<HttpResponseInit> {
  context.log("HTTP trigger function processed a request for telemetry data");

  // Handle CORS preflight
  if (request.method === "OPTIONS") {
    return corsPreflightResponse();
  }

  // Start Event Hub listener on first request (warm start)
  if (!listenerStarted) {
    try {
      await startEventHubListener();
      listenerStarted = true;
    } catch (error) {
      context.error("Failed to start Event Hub listener:", error);
      return corsErrorResponse(
        "IOT_HUB_CONNECTION_FAILED",
        "Failed to initialize IoT Hub connection",
        500,
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }

  try {
    const current = TelemetryStore.getCurrent();
    const history = TelemetryStore.getHistory();

    return corsResponse({
      data: {
        current,
        history,
        count: history.length,
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    context.error("Error retrieving telemetry:", error);
    return corsErrorResponse(
      "TELEMETRY_FETCH_FAILED",
      "Failed to retrieve telemetry data",
      500,
      error instanceof Error ? error.message : "Unknown error"
    );
  }
}

app.http("getTelemetry", {
  methods: ["GET", "OPTIONS"],
  authLevel: "anonymous",
  route: "telemetry",
  handler: getTelemetry,
});
