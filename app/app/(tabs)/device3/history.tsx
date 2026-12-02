import { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { useSecurityTelemetry } from '@/contexts/SecurityTelemetryContext';
import {
	deriveEvents,
	deriveStats,
	formatClock,
	formatRelative,
	SecurityEvent,
} from '@/utils/security';

export default function HistoryScreen() {
	const { history } = useSecurityTelemetry();

	// Tick so relative timestamps advance even without new telemetry.
	const [now, setNow] = useState(Date.now());
	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 15000);
		return () => clearInterval(id);
	}, []);

	const events = useMemo(() => deriveEvents(history), [history]);
	const stats = useMemo(() => deriveStats(events), [events]);

	return (
		<ScrollView
			style={styles.container}
			contentContainerStyle={{ paddingBottom: 32 }}
		>
			{/* ── Session summary ──────────────────── */}
			<View style={styles.section}>
				<Text style={styles.sectionTitle}>📈 Session Summary</Text>
				<View style={styles.statsGrid}>
					<View style={styles.statCell}>
						<Text style={styles.statNumber}>{stats.unlockCount}</Text>
						<Text style={styles.statLabel}>unlocks</Text>
					</View>
					<View style={styles.statCell}>
						<Text style={styles.statNumber}>{stats.lockCount}</Text>
						<Text style={styles.statLabel}>locks</Text>
					</View>
					<View style={styles.statCell}>
						<Text style={[styles.statNumber, { color: '#10b981' }]}>
							{stats.fpMatches}
						</Text>
						<Text style={styles.statLabel}>FP matches</Text>
					</View>
					<View style={styles.statCell}>
						<Text style={[styles.statNumber, { color: '#ef4444' }]}>
							{stats.fpFails}
						</Text>
						<Text style={styles.statLabel}>FP fails</Text>
					</View>
				</View>
			</View>

			{/* Activity timeline */}
			<View style={styles.section}>
				<View style={styles.sectionHeader}>
					<Text style={styles.sectionTitleInline}>
						📜 Activity Log
					</Text>
					{events.length > 0 && (
						<Text style={styles.sectionBadge}>{events.length}</Text>
					)}
				</View>

				{events.length === 0 ? (
					<View style={styles.emptyState}>
						<Text style={styles.emptyIcon}>🕓</Text>
						<Text style={styles.emptyText}>
							No activity recorded yet.
						</Text>
					</View>
				) : (
					events.map((e, idx) => (
						<EventRow
							key={e.id}
							event={e}
							now={now}
							isLast={idx === events.length - 1}
						/>
					))
				)}
			</View>
		</ScrollView>
	);
}

function EventRow({
	event,
	now,
	isLast,
}: {
	event: SecurityEvent;
	now: number;
	isLast: boolean;
}) {
	const cfg = (() => {
		switch (event.kind) {
			case 'door':
				return event.locked
					? {
							icon: '🔒',
							color: '#10b981',
							bg: '#d1fae5',
							title: 'Door locked',
							sub: null as string | null,
						}
					: {
							icon: '🔓',
							color: '#f59e0b',
							bg: '#fef3c7',
							title: 'Door unlocked',
							sub: null,
						};
			case 'motion':
				return {
					icon: '🚶',
					color: '#ef4444',
					bg: '#fee2e2',
					title: 'Motion detected',
					sub: null,
				};
			case 'fingerprint':
				return event.matched
					? {
							icon: '✓',
							color: '#10b981',
							bg: '#d1fae5',
							title: `Fingerprint match · ID ${event.fingerId ?? '?'}`,
							sub:
								event.confidence !== null
									? `confidence ${event.confidence}`
									: null,
						}
					: {
							icon: '✗',
							color: '#ef4444',
							bg: '#fee2e2',
							title: 'Fingerprint rejected',
							sub: null,
						};
		}
	})();

	return (
		<View style={[styles.eventRow, !isLast && styles.eventRowDivider]}>
			<View style={[styles.eventIcon, { backgroundColor: cfg.bg }]}>
				<Text style={[styles.eventIconText, { color: cfg.color }]}>
					{cfg.icon}
				</Text>
			</View>
			<View style={styles.eventBody}>
				<Text style={styles.eventTitle}>{cfg.title}</Text>
				{cfg.sub && <Text style={styles.eventSub}>{cfg.sub}</Text>}
			</View>
			<View style={styles.eventTimeWrap}>
				<Text style={styles.eventTimeRel}>
					{formatRelative(event.timestamp, now)}
				</Text>
				<Text style={styles.eventTimeAbs}>
					{formatClock(event.timestamp)}
				</Text>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#f3f4f6',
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
	sectionHeader: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		marginBottom: 12,
	},
	sectionTitle: {
		fontSize: 16,
		fontWeight: '700',
		color: '#1f2937',
		marginBottom: 12,
	},
	sectionTitleInline: {
		fontSize: 16,
		fontWeight: '700',
		color: '#1f2937',
	},
	sectionBadge: {
		fontSize: 11,
		fontWeight: '700',
		color: '#374151',
		backgroundColor: '#e5e7eb',
		paddingHorizontal: 8,
		paddingVertical: 2,
		borderRadius: 999,
		overflow: 'hidden',
	},

	statsGrid: {
		flexDirection: 'row',
		justifyContent: 'space-between',
	},
	statCell: {
		flex: 1,
		alignItems: 'center',
		paddingVertical: 8,
	},
	statNumber: {
		fontSize: 24,
		fontWeight: '800',
		color: '#1f2937',
	},
	statLabel: {
		fontSize: 11,
		color: '#6b7280',
		marginTop: 2,
	},

	emptyState: {
		paddingVertical: 24,
		alignItems: 'center',
	},
	emptyIcon: { fontSize: 36, marginBottom: 8 },
	emptyText: {
		color: '#9ca3af',
		fontSize: 13,
		textAlign: 'center',
		paddingHorizontal: 24,
	},
	eventRow: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 10,
	},
	eventRowDivider: {
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#e5e7eb',
	},
	eventIcon: {
		width: 36,
		height: 36,
		borderRadius: 18,
		alignItems: 'center',
		justifyContent: 'center',
		marginRight: 12,
	},
	eventIconText: {
		fontSize: 16,
		fontWeight: '700',
	},
	eventBody: { flex: 1 },
	eventTitle: {
		fontSize: 14,
		fontWeight: '600',
		color: '#1f2937',
	},
	eventSub: {
		fontSize: 12,
		color: '#6b7280',
		marginTop: 1,
	},
	eventTimeWrap: { alignItems: 'flex-end' },
	eventTimeRel: {
		fontSize: 12,
		color: '#374151',
		fontWeight: '600',
	},
	eventTimeAbs: {
		fontSize: 10,
		color: '#9ca3af',
		fontFamily: 'monospace',
	},
});
