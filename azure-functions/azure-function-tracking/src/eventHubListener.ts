/**
 * Event Hub Listener - Receives Telemetry from ALL Team Devices
 *
 * UNDERSTANDING THE DATA FLOW:
 * 1. ALL team devices send telemetry to the SAME IoT Hub
 * 2. IoT Hub routes ALL messages to Event Hub (built-in endpoint)
 * 3. This listener subscribes to Event Hub and receives EVERY message
 * 4. Each message is stored in TelemetryStore (in-memory, shared across all devices)
 * 5. Messages are broadcast to Web PubSub → ALL connected Expo app clients receive them
 * 6. The Expo app filters messages by deviceId in each tab
 *
 * FOR STUDENTS:
 * - You don't need to modify this file during Milestone 4
 * - Each student's simulator sends data with their unique deviceId
 * - This listener handles messages from all device types automatically
 * - The Event Hub processes messages as they arrive (no specific order guaranteed)
 *
 * TEAM CONSIDERATIONS:
 * - Multiple device types can send different telemetry structures
 * - As long as all extend BaseTelemetry (deviceId + timestamp), this listener works
 * - The TelemetryStore keeps the last 20 readings from ALL devices combined
 * - For Milestone 5, you may want to increase MAX_READINGS if needed
 */

import { EventHubConsumerClient } from '@azure/event-hubs';
import { WebPubSubServiceClient } from '@azure/web-pubsub';
import { TelemetryStore, TelemetryReading } from './types';

let isListening = false;
let client: EventHubConsumerClient | null = null;
let pubSubClient: WebPubSubServiceClient | null = null;

/**
 * Start listening to IoT Hub messages via Event Hubs
 * Called automatically on first getTelemetry request (warm start)
 */
export async function startEventHubListener(): Promise<void> {
	if (isListening) {
		console.log('Event Hub listener already running');
		return;
	}

	const connectionString = process.env.EVENT_HUB_CONNECTION_STRING;
	const consumerGroup = process.env.EVENT_HUB_CONSUMER_GROUP || '$Default';
	const pubSubConnectionString = process.env.WEB_PUBSUB_CONNECTION_STRING;

	if (!connectionString) {
		throw new Error(
			`EVENT_HUB_CONNECTION_STRING not set in environment variables ${connectionString}`
		);
	}

	console.log('Starting Event Hub listener...');

	client = new EventHubConsumerClient(consumerGroup, connectionString);

	// Initialize SignalR (Web PubSub) client if connection string is provided
	if (pubSubConnectionString) {
		pubSubClient = new WebPubSubServiceClient(
			pubSubConnectionString,
			'telemetry' // Hub name
		);
		console.log('SignalR broadcasting enabled');
	} else {
		console.warn(
			'WEB_PUBSUB_CONNECTION_STRING not set - real-time updates disabled'
		);
	}

	const subscription = client.subscribe({
		processEvents: async (events, context) => {
			for (const event of events) {
				try {
					const body = event.body;

					// Parse telemetry data from device
					// IMPORTANT: This spreads all properties from the device message
					// Works with any telemetry structure as long as it includes deviceId + timestamp
					// TODO: Once team defines custom types, this automatically works with them

					// const reading: TelemetryReading = {
					// 	...body,
					// 	deviceId: body.deviceId || context.partitionId,
					// 	timestamp: body.timestamp || new Date().toISOString(),
					// } as TelemetryReading;
					const reading: TelemetryReading = {
						deviceId: body.deviceId ?? 'tracking-subsystem-01',
						timestamp: body.timestamp ?? new Date().toISOString(),

						gps: {
							latitude: body.gps?.latitude ?? 0,
							longitude: body.gps?.longitude ?? 0,
							fix: body.gps?.fix ?? false,
							unit: "°"
						},

						accelerometer: {
							x: body.accelerometer?.x ?? 0,
							y: body.accelerometer?.y ?? 0,
							z: body.accelerometer?.z ?? 0,
							magnitude: body.accelerometer?.magnitude ?? 0,
							unit: "g"
						},

						environment: {
							temperature: body.environment?.temperature ?? 0,
							humidity: body.environment?.humidity ?? 0,
						},
					};

					// Store in shared memory (accessible by all API functions)
					TelemetryStore.addReading(reading);

					console.log(
						`Received telemetry from device: ${reading.deviceId}`
					);

					// Broadcast to ALL connected clients via Web PubSub
					// NOTE: This sends to EVERY connected Expo app (all team members)
					// Each app filters messages by deviceId in their respective tabs
					if (pubSubClient) {
						try {
							// Web PubSub automatically wraps JSON in message envelope
							await pubSubClient.sendToAll({
								type: 'telemetry',
								data: reading,
							});
							console.log(
								'Broadcasted telemetry to SignalR clients'
							);
						} catch (signalRError) {
							console.error(
								'Error broadcasting to SignalR:',
								signalRError
							);
							// Don't throw - continue processing even if broadcast fails
						}
					}
				} catch (error) {
					console.error('Error processing event:', error);
				}
			}
		},
		processError: async (err, context) => {
			console.error(`Error on partition "${context.partitionId}":`, err);
		},
	});

	isListening = true;
	console.log('Event Hub listener started successfully');
}

/**
 * Stop the Event Hub listener (for cleanup)
 */
export async function stopEventHubListener(): Promise<void> {
	if (client) {
		await client.close();
		isListening = false;
		console.log('Event Hub listener stopped');
	}
}
