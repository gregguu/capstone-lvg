import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    ReactNode,
} from 'react';

import { SignalRService } from '@/services/signalr';

import { TEAM_DEVICES } from '@/config/devices';

import { fetchTelemetry } from '@/services/api';

import {
    TelemetryReading,
    PlantGrowthTelemetry,
} from '@/types/telemetry';

type ConnectionState =
    | 'disconnected'
    | 'connecting'
    | 'connected'
    | 'stale'      // WebSocket may still be open, but no telemetry recently
    | 'error';

interface PlantGrowthTelemetryContextType {
    data: PlantGrowthTelemetry | null;
    history: PlantGrowthTelemetry[];
    isLoading: boolean;
    error: string | null;
    connectionState: ConnectionState;
    /** true when telemetry has been received recently (within 45s). */
    isLive: boolean;
    /** When the last matching telemetry arrived, or null if never. */
    lastTelemetryAt: Date | null;
}

const PlantGrowthTelemetryContext =
    createContext<PlantGrowthTelemetryContextType | null>(null);

/** If we haven't seen telemetry in this many ms, we're stale/offline. */
const STALE_THRESHOLD_MS = 45_000;
/** How often to re-evaluate staleness. */
const HEARTBEAT_INTERVAL_MS = 5_000;

export function PlantGrowthTelemetryProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [data, setData] = useState<PlantGrowthTelemetry | null>(null);
    const [history, setHistory] = useState<PlantGrowthTelemetry[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [connectionState, setConnectionState] =
        useState<ConnectionState>('disconnected');
    const [lastTelemetryAt, setLastTelemetryAt] =
        useState<Date | null>(null);

    const lastSeenRef = useRef<number | null>(null);

    const signalR = useMemo(() => new SignalRService(), []);

    useEffect(() => {
        let isActive = true;

        // STEP 1 — pull whatever the Function App has cached in memory.
        // This survives app restarts (until the function itself cold-starts)
        // and gives us up to ~20 historical readings to seed the timeline.
        fetchTelemetry()
            .then((res) => {
                if (!isActive) return;
                const matching = (res.history ?? []).filter(
                    (r): r is PlantGrowthTelemetry =>
                        r.deviceId === TEAM_DEVICES.device2
                );
                if (matching.length > 0) {
                    console.log(
                        `📜 Seeded ${matching.length} historical readings`
                    );
                    setHistory(matching.slice(-50));
                    const newest = matching[matching.length - 1];
                    setData(newest);

                    // Treat the most recent fetched reading as "last seen"
                    // so we don't immediately flip to stale on a cold start.
                    const ts = new Date(newest.timestamp).getTime();
                    lastSeenRef.current = ts;
                    setLastTelemetryAt(new Date(ts));
                }
            })
            .catch((err) => {
                console.warn('Initial plant growth fetch failed:', err);
            });

        // STEP 2 — start the live WebSocket for incoming telemetry.
        const connect = async () => {
            try {
                console.log('🚀 Plant growth provider connecting...');

                setConnectionState('connecting');
                setError(null);
                setIsLoading(true);

                await signalR.start(
                    (reading: TelemetryReading) => {
                        if (!isActive) return;

                        if (reading.deviceId !== TEAM_DEVICES.device2) {
                            return;
                        }

                        const telemetry = reading as PlantGrowthTelemetry;
                        const now = Date.now();

                        setData(telemetry);
                        setHistory((prev) =>
                            [...prev, telemetry].slice(-50)
                        );

                        lastSeenRef.current = now;
                        setLastTelemetryAt(new Date(now));

                        setIsLoading(false);
                        setError(null);
                        setConnectionState('connected');
                    }
                );

                if (isActive) {
                    setConnectionState('connected');
                    setIsLoading(false); // we have either fetched history or just connected
                }
            } catch (err) {
                if (!isActive) return;

                const errorMessage =
                    err instanceof Error
                        ? err.message
                        : 'Connection failed';

                console.error(
                    'Plant growth connection failed:',
                    errorMessage
                );

                setError(errorMessage);
                setConnectionState('error');
                setIsLoading(false);
            }
        };

        void connect();

        return () => {
            console.log('🛑 Plant growth provider disconnecting...');
            isActive = false;
            setConnectionState('disconnected');
            void signalR.stop();
        };
    }, [signalR]);

    // Heartbeat — detect stale connections (no telemetry in a while).
    useEffect(() => {
        const id = setInterval(() => {
            const lastSeen = lastSeenRef.current;
            if (lastSeen === null) return;

            const stale = Date.now() - lastSeen > STALE_THRESHOLD_MS;

            setConnectionState((prev) => {
                if (prev === 'error') return prev;

                if (stale && prev !== 'stale') {
                    console.warn(
                        '⚠️ Plant growth telemetry stale — no message in',
                        Math.floor((Date.now() - lastSeen) / 1000),
                        'seconds'
                    );
                    return 'stale';
                }
                if (!stale && prev === 'stale') {
                    console.log('✅ Plant growth telemetry recovered');
                    return 'connected';
                }
                return prev;
            });
        }, HEARTBEAT_INTERVAL_MS);

        return () => clearInterval(id);
    }, []);

    const isLive =
        connectionState === 'connected' &&
        lastSeenRef.current !== null &&
        Date.now() - lastSeenRef.current <= STALE_THRESHOLD_MS;

    return (
        <PlantGrowthTelemetryContext.Provider
            value={{
                data,
                history,
                isLoading,
                error,
                connectionState,
                isLive,
                lastTelemetryAt,
            }}
        >
            {children}
        </PlantGrowthTelemetryContext.Provider>
    );
}

export function usePlantGrowthTelemetry() {
    const context = useContext(PlantGrowthTelemetryContext);

    if (!context) {
        throw new Error(
            'usePlantGrowthTelemetry must be used inside PlantGrowthTelemetryProvider'
        );
    }

    return context;
}
