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

import {
    TelemetryReading,
    TrackingTelemetry,
} from '@/types/telemetry';

type ConnectionState =
    | 'disconnected'
    | 'connecting'
    | 'connected'
    | 'stale'
    | 'error';

interface TrackingTelemetryContextType {
    data: TrackingTelemetry | null;
    history: TrackingTelemetry[];
    isLoading: boolean;
    error: string | null;
    connectionState: ConnectionState;

    // telemetry health
    isLive: boolean;
    lastTelemetryAt: Date | null;
}

const TrackingTelemetryContext =
    createContext<TrackingTelemetryContextType | null>(
        null
    );

const STALE_THRESHOLD_MS = 45_000;

const HEARTBEAT_INTERVAL_MS = 5_000;

export function TrackingTelemetryProvider({
    children,
}: {
    children: ReactNode;
}) {
    const [data, setData] =
        useState<TrackingTelemetry | null>(null);

    const [history, setHistory] = useState<
        TrackingTelemetry[]
    >([]);

    const [isLoading, setIsLoading] = useState(true);

    const [error, setError] = useState<string | null>(
        null
    );

    const [connectionState, setConnectionState] =
        useState<ConnectionState>('disconnected');

    const [lastTelemetryAt, setLastTelemetryAt] =
        useState<Date | null>(null);

    /**
     * Prevent duplicate websocket packets
     */
    const lastTimestampRef = useRef<string | null>(
        null
    );

    /**
     * Track telemetry freshness
     */
    const lastSeenRef = useRef<number | null>(null);

    /**
     * Dedicated websocket instance
     * for THIS subsystem only
     */
    const signalR = useMemo(
        () => new SignalRService(),
        []
    );

    useEffect(() => {
        let isActive = true;

        const connect = async () => {
            try {
                console.log(
                    '🚀 Tracking provider connecting...'
                );

                setConnectionState('connecting');

                setError(null);

                setIsLoading(true);

                await signalR.start(
                    (
                        reading: TelemetryReading
                    ) => {
                        if (!isActive) return;

                        /**
                         * Filter to THIS subsystem device
                         */
                        if (
                            reading.deviceId !==
                            TEAM_DEVICES.device1
                        ) {
                            return;
                        }

                        /**
                         * Prevent duplicate packets
                         */
                        if (
                            reading.timestamp ===
                            lastTimestampRef.current
                        ) {
                            return;
                        }

                        lastTimestampRef.current =
                            reading.timestamp;

                        const telemetry =
                            reading as TrackingTelemetry;

                        /**
                         * Protect against incomplete telemetry
                         */
                        if (
                            telemetry.gps?.latitude ==
                                null ||
                            telemetry.gps?.longitude ==
                                null ||
                            telemetry.accelerometer
                                ?.x == null ||
                            telemetry.accelerometer
                                ?.y == null ||
                            telemetry.accelerometer
                                ?.z == null
                        ) {
                            console.warn(
                                '⚠️ Skipping invalid telemetry packet'
                            );
                            return;
                        }

                        const now = Date.now();

                        setData(telemetry);

                        setHistory((prev) =>
                            [
                                ...prev,
                                telemetry,
                            ].slice(-50)
                        );

                        lastSeenRef.current = now;

                        setLastTelemetryAt(
                            new Date(now)
                        );

                        setIsLoading(false);

                        setError(null);

                        setConnectionState(
                            'connected'
                        );
                    }
                );

                if (isActive) {
                    setConnectionState(
                        'connected'
                    );

                    setIsLoading(false);
                }
            } catch (err) {
                if (!isActive) return;

                const errorMessage =
                    err instanceof Error
                        ? err.message
                        : 'Connection failed';

                console.error(
                    'Tracking connection failed:',
                    errorMessage
                );

                setError(errorMessage);

                setConnectionState('error');

                setIsLoading(false);
            }
        };

        void connect();

        return () => {
            console.log(
                '🛑 Tracking provider disconnecting...'
            );

            isActive = false;

            setConnectionState('disconnected');

            void signalR.stop();
        };
    }, [signalR]);

    /**
     * Heartbeat stale connection detection
     */
    useEffect(() => {
        const id = setInterval(() => {
            const lastSeen =
                lastSeenRef.current;

            if (lastSeen === null) return;

            const stale =
                Date.now() - lastSeen >
                STALE_THRESHOLD_MS;

            setConnectionState((prev) => {
                if (prev === 'error')
                    return prev;

                if (
                    stale &&
                    prev !== 'stale'
                ) {
                    console.warn(
                        '⚠️ Tracking telemetry stale'
                    );

                    return 'stale';
                }

                if (
                    !stale &&
                    prev === 'stale'
                ) {
                    console.log(
                        '✅ Tracking telemetry recovered'
                    );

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
        Date.now() -
            lastSeenRef.current <=
            STALE_THRESHOLD_MS;

    return (
        <TrackingTelemetryContext.Provider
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
        </TrackingTelemetryContext.Provider>
    );
}

export function useTrackingTelemetry() {
    const context = useContext(
        TrackingTelemetryContext
    );

    if (!context) {
        throw new Error(
            'useTrackingTelemetry must be used inside TrackingTelemetryProvider'
        );
    }

    return context;
}