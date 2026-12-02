import { useEffect, useState } from 'react';
import {
	ActivityIndicator,
	Alert,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
} from 'react-native';

import { useSecurityTelemetry } from '@/contexts/SecurityTelemetryContext';
import { useAuth } from '@/contexts/AuthContext';
import { TEAM_DEVICES } from '@/config/devices';
import { sendCommand } from '@/services/api';
import { Fingerprint, Trash2, Plus, X, Check, AlertTriangle } from 'lucide-react-native';

const MIN_ID = 1;
const MAX_ID = 127;

export default function FingerprintsScreen() {
	const { user } = useAuth();
	const { data, isLive } = useSecurityTelemetry();
	const [fingerIdInput, setFingerIdInput] = useState('');
	const [pendingAction, setPendingAction] = useState<string | null>(null);

	const enrolledIds = data?.enrolledIds ?? [];
	const enrollment = data?.enrollment ?? {
		state: 'idle' as const,
		fingerId: null,
		message: '',
	};
	const isEnrolling = enrollment.state === 'running';
	const isOwner = user?.role === 'owner';

	// Clear input when enrollment finishes successfully
	useEffect(() => {
		if (enrollment.state === 'success') {
			setFingerIdInput('');
		}
	}, [enrollment.state]);

	async function handleEnroll() {
		const id = parseInt(fingerIdInput, 10);

		if (isNaN(id) || id < MIN_ID || id > MAX_ID) {
			Alert.alert(
				'Invalid ID',
				`Finger ID must be a number between ${MIN_ID} and ${MAX_ID}.`,
			);
			return;
		}

		if (enrolledIds.includes(id)) {
			Alert.alert(
				'ID Already Used',
				`Finger ID ${id} is already enrolled. Delete it first if you want to re-enroll.`,
			);
			return;
		}

		if (!isLive) {
			Alert.alert(
				'Offline',
				"Can't start enrollment while the device is offline.",
			);
			return;
		}

		setPendingAction('enroll');
		try {
			await sendCommand(TEAM_DEVICES.device3, {
				method: 'EnrollFingerprint',
				payload: { fingerId: id },
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Unknown error';
			Alert.alert('Enrollment Failed', msg);
		} finally {
			setPendingAction(null);
		}
	}

	async function handleCancel() {
		setPendingAction('cancel');
		try {
			await sendCommand(TEAM_DEVICES.device3, {
				method: 'CancelEnrollment',
				payload: {},
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Unknown error';
			Alert.alert('Cancel Failed', msg);
		} finally {
			setPendingAction(null);
		}
	}

	function handleDeleteConfirm(id: number) {
		Alert.alert(
			'Delete fingerprint?',
			`This will remove ID ${id} from the device. The person whose fingerprint this was will no longer be able to unlock the door.`,
			[
				{ text: 'Cancel', style: 'cancel' },
				{
					text: 'Delete',
					style: 'destructive',
					onPress: () => doDelete(id),
				},
			],
		);
	}

	async function doDelete(id: number) {
		if (!isLive) {
			Alert.alert(
				'Offline',
				"Can't delete fingerprints while the device is offline.",
			);
			return;
		}

		setPendingAction(`delete-${id}`);
		try {
			await sendCommand(TEAM_DEVICES.device3, {
				method: 'DeleteFingerprint',
				payload: { fingerId: id },
			});
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Unknown error';
			Alert.alert('Delete Failed', msg);
		} finally {
			setPendingAction(null);
		}
	}

	const enrollDisabled =
		!isOwner ||
		!isLive ||
		isEnrolling ||
		pendingAction === 'enroll' ||
		fingerIdInput.length === 0;

	return (
		<ScrollView
			style={styles.container}
			contentContainerStyle={{ paddingBottom: 32 }}
		>
			{/* Enrollment status card (when active) */}
			{enrollment.state !== 'idle' && (
				<View
					style={[
						styles.statusCard,
						enrollment.state === 'running' && styles.statusRunning,
						enrollment.state === 'success' && styles.statusSuccess,
						enrollment.state === 'failed' && styles.statusFailed,
					]}
				>
					<View style={styles.statusIcon}>
						{enrollment.state === 'running' ? (
							<ActivityIndicator color="#0369a1" size="large" />
						) : enrollment.state === 'success' ? (
							<Check size={32} color="#059669" />
						) : (
							<AlertTriangle size={32} color="#dc2626" />
						)}
					</View>
					<View style={{ flex: 1 }}>
						<Text style={styles.statusTitle}>
							{enrollment.state === 'running'
								? `Enrolling ID ${enrollment.fingerId ?? '?'}…`
								: enrollment.state === 'success'
									? `✓ ID ${enrollment.fingerId} enrolled`
									: `✗ Enrollment failed`}
						</Text>
						<Text style={styles.statusMessage}>
							{enrollment.message || 'Place finger on sensor.'}
						</Text>
						{enrollment.state === 'running' && isOwner && (
							<Pressable
								style={styles.cancelButton}
								onPress={handleCancel}
								disabled={pendingAction === 'cancel'}
							>
								<X size={14} color="#dc2626" />
								<Text style={styles.cancelButtonText}>Cancel</Text>
							</Pressable>
						)}
					</View>
				</View>
			)}

			{/* Enroll new fingerprint (owner only) */}
			{isOwner ? (
				<View style={styles.section}>
					<Text style={styles.sectionTitle}>➕ Enroll new fingerprint</Text>
					<Text style={styles.sectionHint}>
						Enter an ID between {MIN_ID} and {MAX_ID}, then have the new
						person ready to press their finger on the sensor.
					</Text>

					<View style={styles.inputRow}>
						<TextInput
							style={styles.input}
							placeholder="ID (1-127)"
							placeholderTextColor="#9ca3af"
							value={fingerIdInput}
							onChangeText={(t) =>
								setFingerIdInput(t.replace(/[^0-9]/g, ''))
							}
							keyboardType="number-pad"
							maxLength={3}
							editable={!isEnrolling && !!isLive}
						/>
						<Pressable
							style={[
								styles.enrollButton,
								enrollDisabled && styles.buttonDisabled,
							]}
							onPress={handleEnroll}
							disabled={enrollDisabled}
						>
							{pendingAction === 'enroll' ? (
								<ActivityIndicator color="#ffffff" />
							) : (
								<>
									<Plus size={16} color="#ffffff" />
									<Text style={styles.enrollButtonText}>
										Enroll
									</Text>
								</>
							)}
						</Pressable>
					</View>

					{!isLive && (
						<Text style={styles.offlineNote}>
							⚠️ Enrollment unavailable while device is offline.
						</Text>
					)}
				</View>
			) : (
				<View style={styles.section}>
					<Text style={styles.sectionTitle}>👁️ Read-only access</Text>
					<Text style={styles.sectionHint}>
						Sign in as an owner to enroll or delete fingerprints.
					</Text>
				</View>
			)}

			{/* List of enrolled IDs */}
			<View style={styles.section}>
				<View style={styles.sectionHeader}>
					<Text style={styles.sectionTitleInline}>
						🗂️ Enrolled fingerprints
					</Text>
					<Text style={styles.sectionBadge}>{enrolledIds.length}</Text>
				</View>

				{enrolledIds.length === 0 ? (
					<View style={styles.emptyState}>
						<Fingerprint size={36} color="#cbd5e1" />
						<Text style={styles.emptyText}>
							No fingerprints enrolled yet.
						</Text>
						{isOwner && (
							<Text style={styles.emptySubtext}>
								Use the form above to add the first one.
							</Text>
						)}
					</View>
				) : (
					[...enrolledIds]
						.sort((a, b) => a - b)
						.map((id, idx) => (
							<View
								key={id}
								style={[
									styles.row,
									idx !== enrolledIds.length - 1 &&
										styles.rowDivider,
								]}
							>
								<View style={styles.rowIcon}>
									<Fingerprint size={20} color="#dc2626" />
								</View>
								<View style={styles.rowBody}>
									<Text style={styles.rowTitle}>ID {id}</Text>
									<Text style={styles.rowSub}>
										Slot #{id} of {MAX_ID}
									</Text>
								</View>
								{isOwner && (
									<Pressable
										style={[
											styles.deleteButton,
											(pendingAction === `delete-${id}` ||
												!isLive) &&
												styles.buttonDisabled,
										]}
										onPress={() => handleDeleteConfirm(id)}
										disabled={
											pendingAction === `delete-${id}` ||
											!isLive
										}
									>
										{pendingAction === `delete-${id}` ? (
											<ActivityIndicator
												size="small"
												color="#dc2626"
											/>
										) : (
											<Trash2 size={16} color="#dc2626" />
										)}
									</Pressable>
								)}
							</View>
						))
				)}
			</View>

			{/* Demo helper text */}
			{isOwner && (
				<View style={styles.helper}>
					<Text style={styles.helperTitle}>How enrollment works</Text>
					<Text style={styles.helperText}>
						1. Enter an unused ID and tap Enroll{'\n'}
						2. The person being enrolled presses their finger on the
						sensor at the door{'\n'}
						3. After 2-3 presses the sensor saves the template
						{'\n'}4. Status updates here in real time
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

	statusCard: {
		marginHorizontal: 16,
		marginTop: 16,
		padding: 16,
		borderRadius: 16,
		flexDirection: 'row',
		alignItems: 'center',
		gap: 14,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.06,
		shadowRadius: 6,
		elevation: 2,
	},
	statusRunning: {
		backgroundColor: '#e0f2fe',
		borderLeftWidth: 4,
		borderLeftColor: '#0369a1',
	},
	statusSuccess: {
		backgroundColor: '#d1fae5',
		borderLeftWidth: 4,
		borderLeftColor: '#059669',
	},
	statusFailed: {
		backgroundColor: '#fee2e2',
		borderLeftWidth: 4,
		borderLeftColor: '#dc2626',
	},
	statusIcon: {
		width: 44,
		alignItems: 'center',
	},
	statusTitle: {
		fontSize: 15,
		fontWeight: '700',
		color: '#0f172a',
		marginBottom: 2,
	},
	statusMessage: {
		fontSize: 13,
		color: '#475569',
		lineHeight: 18,
	},

	cancelButton: {
		flexDirection: 'row',
		alignItems: 'center',
		alignSelf: 'flex-start',
		marginTop: 10,
		paddingHorizontal: 10,
		paddingVertical: 6,
		borderRadius: 8,
		borderWidth: 1,
		borderColor: '#dc2626',
		backgroundColor: '#ffffff',
		gap: 4,
	},
	cancelButtonText: {
		color: '#dc2626',
		fontSize: 12,
		fontWeight: '700',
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
		marginBottom: 6,
	},
	sectionTitleInline: {
		fontSize: 16,
		fontWeight: '700',
		color: '#1f2937',
	},
	sectionHint: {
		fontSize: 13,
		color: '#6b7280',
		lineHeight: 18,
		marginBottom: 14,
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

	inputRow: {
		flexDirection: 'row',
		gap: 10,
		alignItems: 'stretch',
	},
	input: {
		flex: 1,
		paddingHorizontal: 12,
		paddingVertical: 10,
		borderRadius: 10,
		borderWidth: 1,
		borderColor: '#e5e7eb',
		backgroundColor: '#f9fafb',
		fontSize: 16,
		color: '#1f2937',
	},
	enrollButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		paddingHorizontal: 16,
		borderRadius: 10,
		backgroundColor: '#dc2626',
		gap: 6,
		minWidth: 110,
	},
	enrollButtonText: {
		color: '#ffffff',
		fontSize: 14,
		fontWeight: '700',
	},
	buttonDisabled: {
		opacity: 0.4,
	},
	offlineNote: {
		fontSize: 12,
		color: '#b45309',
		marginTop: 10,
		fontStyle: 'italic',
	},

	emptyState: {
		paddingVertical: 28,
		alignItems: 'center',
		gap: 6,
	},
	emptyText: {
		fontSize: 14,
		color: '#9ca3af',
		fontWeight: '600',
	},
	emptySubtext: {
		fontSize: 12,
		color: '#9ca3af',
	},

	row: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
		gap: 12,
	},
	rowDivider: {
		borderBottomWidth: StyleSheet.hairlineWidth,
		borderBottomColor: '#e5e7eb',
	},
	rowIcon: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: '#fee2e2',
		alignItems: 'center',
		justifyContent: 'center',
	},
	rowBody: { flex: 1 },
	rowTitle: {
		fontSize: 15,
		fontWeight: '700',
		color: '#1f2937',
	},
	rowSub: {
		fontSize: 12,
		color: '#9ca3af',
		marginTop: 1,
	},
	deleteButton: {
		width: 36,
		height: 36,
		borderRadius: 10,
		alignItems: 'center',
		justifyContent: 'center',
		backgroundColor: '#fee2e2',
	},

	helper: {
		marginHorizontal: 16,
		marginTop: 16,
		padding: 14,
		backgroundColor: '#f8fafc',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#e5e7eb',
	},
	helperTitle: {
		fontSize: 13,
		fontWeight: '700',
		color: '#475569',
		marginBottom: 6,
	},
	helperText: {
		fontSize: 12,
		color: '#64748b',
		lineHeight: 18,
	},
});
