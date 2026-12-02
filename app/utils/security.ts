import { SecurityTelemetry } from '@/types/telemetry';

export function formatRelative(iso: string, now: number): string {
	const then = new Date(iso).getTime();
	const diffMs = Math.max(0, now - then);
	const s = Math.floor(diffMs / 1000);
	if (s < 5) return 'just now';
	if (s < 60) return `${s}s ago`;
	const m = Math.floor(s / 60);
	if (m < 60) return `${m}m ago`;
	const h = Math.floor(m / 60);
	if (h < 24) return `${h}h ago`;
	const d = Math.floor(h / 24);
	return `${d}d ago`;
}

export function formatClock(iso: string): string {
	return new Date(iso).toLocaleTimeString([], {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	});
}

export type SecurityEvent =
	| {
			kind: 'door';
			id: string;
			timestamp: string;
			locked: boolean;
	  }
	| {
			kind: 'motion';
			id: string;
			timestamp: string;
	  }
	| {
			kind: 'fingerprint';
			id: string;
			timestamp: string;
			matched: boolean;
			fingerId: number | null;
			confidence: number | null;
	  };

export function deriveEvents(history: SecurityTelemetry[]): SecurityEvent[] {
	const events: SecurityEvent[] = [];

	let prevDoor: boolean | undefined = undefined;
	let prevMotion: boolean | undefined = undefined;
	let prevFpKey: string | undefined = undefined;

	for (let i = 0; i < history.length; i++) {
		const r = history[i];

		if (prevDoor === undefined || r.doorLocked !== prevDoor) {
			if (prevDoor !== undefined) {
				events.push({
					kind: 'door',
					id: `door-${r.timestamp}-${i}`,
					timestamp: r.timestamp,
					locked: r.doorLocked,
				});
			}
			prevDoor = r.doorLocked;
		}

		if (r.motionDetected && !prevMotion) {
			events.push({
				kind: 'motion',
				id: `motion-${r.timestamp}-${i}`,
				timestamp: r.timestamp,
			});
		}
		prevMotion = r.motionDetected;

		if (r.lastFingerprint) {
			const key = `${r.timestamp}|${r.lastFingerprint.id}|${r.lastFingerprint.matched}`;
			if (key !== prevFpKey) {
				events.push({
					kind: 'fingerprint',
					id: `fp-${key}-${i}`,
					timestamp: r.timestamp,
					matched: r.lastFingerprint.matched,
					fingerId: r.lastFingerprint.id,
					confidence: r.lastFingerprint.confidence,
				});
				prevFpKey = key;
			}
		}
	}

	return events.reverse(); // newest first
}

export type Stats = {
	unlockCount: number;
	lockCount: number;
	motionCount: number;
	fpMatches: number;
	fpFails: number;
};

export function deriveStats(events: SecurityEvent[]): Stats {
	const s: Stats = {
		unlockCount: 0,
		lockCount: 0,
		motionCount: 0,
		fpMatches: 0,
		fpFails: 0,
	};
	for (const e of events) {
		if (e.kind === 'door') {
			if (e.locked) s.lockCount++;
			else s.unlockCount++;
		} else if (e.kind === 'motion') {
			s.motionCount++;
		} else if (e.kind === 'fingerprint') {
			if (e.matched) s.fpMatches++;
			else s.fpFails++;
		}
	}
	return s;
}
