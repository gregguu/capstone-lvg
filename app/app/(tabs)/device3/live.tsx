import { useEffect, useMemo, useState } from 'react';
import {
	ActivityIndicator,
	Alert,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from 'react-native';

import { useSecurityTelemetry } from '@/contexts/SecurityTelemetryContext';
import { useAuth } from '@/contexts/AuthContext';
import { TEAM_DEVICES } from '@/config/devices';
import { sendCommand } from '@/services/api';
import { DeviceCommand } from '@/types/commands';
import {
	deriveEvents,
	formatRelative,
	SecurityEvent,
} from '@/utils/security';

export default function LiveScreen() {
	const { user } = useAuth();
	const {
		data,
		history,
		isLoading,
		connectionState,
		error,
		isLive,
		lastTelemetryAt,
	} = useSecurityTelemetry();
	const [isExecutingCommand, setIsExecutingCommand] = useState(false);

	// Tick so relative timestamps advance even without new telemetry.
	const [now, setNow] = useState(Date.now());
	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 15000);
		return () => clearInterval(id);
	}, []);

	async function handleCommand(command: DeviceCommand) {
		if (isExecutingCommand) return; // ignore rapid re-tap
		
		if (!isLive) {
			Alert.alert('Offline', "Can't send commands while the device is offline.");
			return;
		}

		setIsExecutingCommand(true);
		try {
			await sendCommand(TEAM_DEVICES.device3, command);
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Unknown error';
			Alert.alert('Command Failed', msg);
		} finally {
			// Small cooldown so IoT Hub has time to clear the previous method invocation
			setTimeout(() => setIsExecutingCommand(false), 800);
		}
	}

	const events = useMemo(() => deriveEvents(history), [history]);
	const lastMotion = events.find((e) => e.kind === 'motion');
	const lastFp = events.find((e) => e.kind === 'fingerprint') as
		| (SecurityEvent & { kind: 'fingerprint' })
		| undefined;

	if (isLoading && !data && connectionState === 'connecting') {
		return (
			<View style={styles.centerContainer}>
				<ActivityIndicator size="large" color="#dc2626" />
				<Text style={styles.loadingText}>
					Connecting to Security Subsystem...
				</Text>
				<Text style={styles.loadingHint}>
					Make sure your device simulator or reterminal is running
				</Text>
			</View>
		);
	}

	const controlsDisabled = !isLive || isExecutingCommand;

	return (
		<ScrollView
			style={styles.container}
			contentContainerStyle={{ paddingBottom: 32 }}
		>
			{/*  Connection strip */}
			<View style={styles.statusStrip}>
				<View style={styles.statusLeft}>
					<View
						style={[
							styles.connectionDot,
							isLive
								? styles.connectionDotConnected
								: connectionState === 'error'
									? styles.connectionDotError
									: connectionState === 'stale'
										? styles.connectionDotStale
										: styles.connectionDotDisconnected,
						]}
					/>
					<Text style={styles.statusText}>
						{isLive
							? 'LIVE'
							: connectionState === 'error'
								? 'ERROR'
								: connectionState === 'stale'
									? 'OFFLINE'
									: 'CONNECTING…'}
					</Text>
				</View>
				<Text style={styles.deviceIdText}>{TEAM_DEVICES.device3}</Text>
			</View>

			{/* Offline / Error banner  */}
			{!isLive && (
				<View
					style={[
						styles.banner,
						connectionState === 'error'
							? styles.bannerError
							: styles.bannerWarn,
					]}
				>
					<Text style={styles.bannerIcon}>
						{connectionState === 'error' ? '⛔' : '⚠️'}
					</Text>
					<View style={{ flex: 1 }}>
						<Text style={styles.bannerTitle}>
							{connectionState === 'error'
								? 'Connection error'
								: connectionState === 'stale'
									? 'Offline'
									: 'Waiting for telemetry'}
						</Text>
						<Text style={styles.bannerBody}>
							{connectionState === 'error'
								? error ??
									'Could not reach the server. Check your network.'
								: connectionState === 'stale'
									? `Showing last known values${
											lastTelemetryAt
												? ` from ${formatRelative(
														lastTelemetryAt.toISOString(),
														now,
													)}`
												: ''
										}.`
									: 'Attempting to load data'}
						</Text>
					</View>
				</View>
			)}

			{/* Door State */}
			<View style={styles.heroWrap}>
				<View
					style={[
						styles.hero,
						data?.doorLocked === undefined
							? styles.heroIdle
							: data.doorLocked
								? styles.heroLocked
								: styles.heroUnlocked,
						!isLive && styles.heroStale,
					]}
				>
					<Text style={styles.heroIcon}>
						{data?.doorLocked === undefined
							? '⏳'
							: data.doorLocked
								? '🔒'
								: '🔓'}
					</Text>
					<Text style={styles.heroLabel}>
						{data?.doorLocked === undefined
							? 'WAITING'
							: data.doorLocked
								? 'LOCKED'
								: 'UNLOCKED'}
					</Text>
					{data && (
						<Text style={styles.heroSub}>
							{isLive ? 'Updated ' : 'Last seen '}
							{formatRelative(data.timestamp, now)}
						</Text>
					)}
				</View>
			</View>

			{/* Quick Stat Tiles */}
			<View style={styles.tileRow}>
				<View
					style={[
						styles.tile,
						data?.motionDetected && isLive && styles.tileAlert,
						!isLive && styles.tileStale,
					]}
				>
					<Text style={styles.tileIcon}>🚶</Text>
					<Text style={styles.tileLabel}>Motion</Text>
					<Text style={styles.tileValue}>
						{data?.motionDetected ? 'ACTIVE' : 'Clear'}
					</Text>
					{lastMotion && (
						<Text style={styles.tileSub}>
							{formatRelative(lastMotion.timestamp, now)}
						</Text>
					)}
				</View>

				<View
					style={[
						styles.tile,
						lastFp &&
							isLive &&
							(lastFp.matched ? styles.tileOk : styles.tileAlert),
						!isLive && styles.tileStale,
					]}
				>
					<Text style={styles.tileIcon}>👆</Text>
					<Text style={styles.tileLabel}>Last Scan</Text>
					<Text style={styles.tileValue}>
						{lastFp
							? lastFp.matched
								? `✓ ID ${lastFp.fingerId ?? '?'}`
								: '✗ No match'
							: '—'}
					</Text>
					{lastFp && (
						<Text style={styles.tileSub}>
							{formatRelative(lastFp.timestamp, now)}
						</Text>
					)}
				</View>

				<View style={[styles.tile, !isLive && styles.tileStale]}>
					<Text style={styles.tileIcon}>📊</Text>
					<Text style={styles.tileLabel}>Events</Text>
					<Text style={styles.tileValue}>{events.length}</Text>
				</View>
			</View>

			{/* Door Controls (owner only) */}
			{user?.role === 'owner' && (
				<View style={styles.section}>
					<Text style={styles.sectionTitle}>🎮 Door Controls</Text>
					<View style={styles.buttonRow}>
						<Pressable
							style={[
								styles.button,
								styles.buttonLock,
								controlsDisabled && styles.buttonDisabled,
							]}
							onPress={() =>
								handleCommand({ method: 'LockDoor', payload: {} })
							}
							disabled={controlsDisabled}
						>
							<Text style={styles.buttonText}>🔒 Lock</Text>
						</Pressable>
						<Pressable
							style={[
								styles.button,
								styles.buttonUnlock,
								controlsDisabled && styles.buttonDisabled,
							]}
							onPress={() =>
								handleCommand({
									method: 'UnlockDoor',
									payload: {},
								})
							}
							disabled={controlsDisabled}
						>
							<Text style={styles.buttonText}>🔓 Unlock</Text>
						</Pressable>
					</View>
					{!isLive && (
						<Text style={styles.disabledNote}>
							Controls disabled while offline.
						</Text>
					)}
					{isExecutingCommand && (
						<ActivityIndicator
							style={{ marginTop: 12 }}
							color="#3b82f6"
						/>
					)}
				</View>
			)}

			{/* Non-owner notice */}
			{user?.role !== 'owner' && (
				<View style={styles.section}>
					<Text style={styles.sectionTitle}>👁️ Read-only access</Text>
					<Text style={styles.instructionText}>
						Sign in as an owner to control the door.
					</Text>
				</View>
			)}
		</ScrollView>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#f3f4f6',
	},
	centerContainer: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		padding: 24,
		backgroundColor: '#f3f4f6',
	},
	loadingText: {
		fontSize: 16,
		fontWeight: '600',
		color: '#1f2937',
		marginTop: 16,
	},
	loadingHint: {
		fontSize: 13,
		color: '#9ca3af',
		marginTop: 8,
		textAlign: 'center',
	},

	statusStrip: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingVertical: 10,
		backgroundColor: '#ffffff',
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#e5e7eb',
	},
	statusLeft: { flexDirection: 'row', alignItems: 'center' },
	connectionDot: {
		width: 8,
		height: 8,
		borderRadius: 4,
		marginRight: 8,
	},
	connectionDotConnected: { backgroundColor: '#10b981' },
	connectionDotDisconnected: { backgroundColor: '#f59e0b' },
	connectionDotStale: { backgroundColor: '#f59e0b' },
	connectionDotError: { backgroundColor: '#ef4444' },
	statusText: {
		fontSize: 11,
		fontWeight: '700',
		color: '#374151',
		letterSpacing: 1,
	},
	deviceIdText: {
		fontSize: 11,
		color: '#9ca3af',
		fontFamily: 'monospace',
	},

	banner: {
		marginHorizontal: 16,
		marginTop: 12,
		padding: 12,
		borderRadius: 10,
		flexDirection: 'row',
		alignItems: 'flex-start',
		gap: 10,
	},
	bannerWarn: {
		backgroundColor: '#fef3c7',
		borderLeftWidth: 4,
		borderLeftColor: '#f59e0b',
	},
	bannerError: {
		backgroundColor: '#fee2e2',
		borderLeftWidth: 4,
		borderLeftColor: '#dc2626',
	},
	bannerIcon: {
		fontSize: 18,
	},
	bannerTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: '#1f2937',
		marginBottom: 2,
	},
	bannerBody: {
		fontSize: 12,
		color: '#374151',
		lineHeight: 16,
	},

	heroWrap: {
		marginHorizontal: 16,
		marginTop: 16,
	},
	hero: {
		paddingVertical: 28,
		borderRadius: 20,
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 6 },
		shadowOpacity: 0.12,
		shadowRadius: 12,
		elevation: 6,
	},
	heroIdle: { backgroundColor: '#e5e7eb' },
	heroLocked: { backgroundColor: '#d1fae5' },
	heroUnlocked: { backgroundColor: '#fef3c7' },
	heroStale: { opacity: 0.55 },
	heroIcon: { fontSize: 56, marginBottom: 8 },
	heroLabel: {
		fontSize: 28,
		fontWeight: '800',
		color: '#1f2937',
		letterSpacing: 2,
	},
	heroSub: {
		fontSize: 13,
		color: '#6b7280',
		marginTop: 6,
	},

	tileRow: {
		flexDirection: 'row',
		gap: 10,
		marginHorizontal: 16,
		marginTop: 16,
	},
	tile: {
		flex: 1,
		backgroundColor: '#ffffff',
		paddingVertical: 14,
		paddingHorizontal: 8,
		borderRadius: 14,
		alignItems: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.06,
		shadowRadius: 4,
		elevation: 2,
	},
	tileOk: { backgroundColor: '#ecfdf5' },
	tileAlert: { backgroundColor: '#fef2f2' },
	tileStale: { opacity: 0.55 },
	tileIcon: { fontSize: 22, marginBottom: 4 },
	tileLabel: {
		fontSize: 11,
		color: '#6b7280',
		textTransform: 'uppercase',
		letterSpacing: 0.5,
		fontWeight: '600',
	},
	tileValue: {
		fontSize: 16,
		fontWeight: '700',
		color: '#1f2937',
		marginTop: 2,
	},
	tileSub: {
		fontSize: 11,
		color: '#9ca3af',
		marginTop: 2,
	},

	section: {
		marginHorizontal: 16,
		marginTop: 16,
		padding: 16,
		backgroundColor: '#ffffff',
		borderRadius: 16,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.06,
		shadowRadius: 6,
		elevation: 2,
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#1f2937',
		marginBottom: 12,
	},

	buttonRow: { flexDirection: 'row', gap: 12 },
	button: {
		flex: 1,
		paddingVertical: 14,
		borderRadius: 12,
		alignItems: 'center',
	},
	buttonLock: { backgroundColor: '#10b981' },
	buttonUnlock: { backgroundColor: '#f59e0b' },
	buttonDisabled: { opacity: 0.35 },
	buttonText: {
		color: '#ffffff',
		fontSize: 15,
		fontWeight: '700',
	},
	disabledNote: {
		fontSize: 12,
		color: '#6b7280',
		fontStyle: 'italic',
		marginTop: 10,
		textAlign: 'center',
	},

	instructionText: {
		fontSize: 14,
		color: '#6b7280',
		lineHeight: 20,
	},
});
