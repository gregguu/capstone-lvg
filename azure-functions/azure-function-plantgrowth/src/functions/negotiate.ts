import {
	app,
	HttpRequest,
	HttpResponseInit,
	InvocationContext,
} from '@azure/functions';
import { WebPubSubServiceClient } from '@azure/web-pubsub';
import {
	corsResponse,
	corsErrorResponse,
	corsPreflightResponse,
} from '../utils/cors';

/**
 * SignalR negotiate endpoint (Azure Web PubSub)
 *
 * Returns connection info for clients to connect to Azure Web PubSub.
 * Generates a client access token with appropriate permissions.
 *
 * POST /api/negotiate
 *
 * @returns { url: string } - WebSocket connection URL with embedded token
 */
export async function negotiate(
	request: HttpRequest,
	context: InvocationContext
): Promise<HttpResponseInit> {
	// Handle CORS preflight
	if (request.method === 'OPTIONS') {
		return corsPreflightResponse();
	}

	try {
		const connectionString = process.env.WEB_PUBSUB_CONNECTION_STRING;

		if (!connectionString) {
			context.error(
				'WEB_PUBSUB_CONNECTION_STRING not set in environment variables'
			);
			return corsErrorResponse(
				'WEB_PUBSUB_NOT_CONFIGURED',
				'SignalR service (Web PubSub) not configured',
				500
			);
		}

		// Create Web PubSub service client
		const serviceClient = new WebPubSubServiceClient(
			connectionString,
			'telemetry' // Hub name - must match in Event Hub listener
		);

		// Generate client access token
		const token = await serviceClient.getClientAccessToken({
			userId: request.headers.get('x-user-id') || 'anonymous',
			roles: ['webpubsub.sendToGroup', 'webpubsub.joinLeaveGroup'],
		});

		context.log('Generated SignalR connection token for client');

		return corsResponse({
			data: {
				url: token.url,
			},
			timestamp: new Date().toISOString(),
		});
	} catch (error) {
		context.error('Error in negotiate endpoint:', error);
		return corsErrorResponse(
			'NEGOTIATE_FAILED',
			'Failed to negotiate SignalR connection',
			500,
			error instanceof Error ? error.message : 'Unknown error'
		);
	}
}

app.http('negotiate', {
	methods: ['GET', 'POST', 'OPTIONS'],
	authLevel: 'anonymous',
	handler: negotiate,
});
