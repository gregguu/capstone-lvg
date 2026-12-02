import { useMemo } from 'react';

import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    ScrollView,
    Dimensions,
} from 'react-native';

import { LineChart } from 'react-native-chart-kit';

import { MY_DEVICE_ID } from '@/config/devices';

import { useTrackingTelemetry } from '@/contexts/TrackingTelemetryContext';

const screenWidth = Dimensions.get('window').width;

export default function MotionScreen() {
    const {
        data,
        history,
        isLoading,
        error,
        connectionState,
    } = useTrackingTelemetry();

    // Loading state
    if (isLoading && connectionState !== 'error') {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator
                    size="large"
                    color="#2563eb"
                />

                <Text style={styles.loadingText}>
                    Connecting to motion subsystem...
                </Text>
            </View>
        );
    }

    // Error state
    if (connectionState === 'error') {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.errorTitle}>
                    ⚠️ Connection Error
                </Text>

                <Text style={styles.errorText}>
                    {error}
                </Text>
            </View>
        );
    }

    // No data yet
    if (!data) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.loadingText}>
                    Waiting for accelerometer telemetry...
                </Text>

                <Text style={styles.errorText}>
                    Listening for: {MY_DEVICE_ID}
                </Text>
            </View>
        );
    }

    // Build chart datasets from telemetry history
    const chartData = useMemo(() => {
        const recentHistory = history.slice(-12);

        return {
            labels: recentHistory.map((_, index) =>
                index === recentHistory.length - 1
                    ? 'Now'
                    : ''
            ),

            datasets: [
                {
                    data: recentHistory.map(
                        (reading) =>
                            reading.accelerometer?.x ?? 0
                    ),

                    color: () => '#ef4444',
                    strokeWidth: 2,
                },

                {
                    data: recentHistory.map(
                        (reading) =>
                            reading.accelerometer?.y ?? 0
                    ),

                    color: () => '#10b981',
                    strokeWidth: 2,
                },

                {
                    data: recentHistory.map(
                        (reading) =>
                            reading.accelerometer?.z ?? 0
                    ),

                    color: () => '#3b82f6',
                    strokeWidth: 2,
                },
            ],

            legend: ['X Axis', 'Y Axis', 'Z Axis'],
        };
    }, [history]);

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>
                    Motion Analytics
                </Text>

                <Text style={styles.subtitle}>
                    {MY_DEVICE_ID}
                </Text>

                <View style={styles.connectionBadge}>
                    <View
                        style={[
                            styles.connectionDot,
                            {
                                backgroundColor:
                                    connectionState ===
                                    'connected'
                                        ? '#10b981'
                                        : '#ef4444',
                            },
                        ]}
                    />

                    <Text style={styles.connectionText}>
                        {connectionState === 'connected'
                            ? 'Live Telemetry'
                            : 'Disconnected'}
                    </Text>
                </View>
            </View>

            {/* Current Motion Stats */}
            <View style={styles.grid}>
                <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>
                        X Axis
                    </Text>

                    <Text style={styles.metricValue}>
                        {(
                            data.accelerometer?.x ?? 0
                        ).toFixed(2)}
                    </Text>
                </View>

                <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>
                        Y Axis
                    </Text>

                    <Text style={styles.metricValue}>
                        {(
                            data.accelerometer?.y ?? 0
                        ).toFixed(2)}
                    </Text>
                </View>

                <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>
                        Z Axis
                    </Text>

                    <Text style={styles.metricValue}>
                        {(
                            data.accelerometer?.z ?? 0
                        ).toFixed(2)}
                    </Text>
                </View>

                <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>
                        Magnitude
                    </Text>

                    <Text style={styles.metricValue}>
                        {(
                            data.accelerometer?.magnitude ??
                            0
                        ).toFixed(2)}
                    </Text>
                </View>
            </View>

            {/* Motion Chart */}
            <View style={styles.chartCard}>
                <Text style={styles.chartTitle}>
                    Accelerometer Motion
                </Text>

                <LineChart
                    data={chartData}
                    width={screenWidth - 32}
                    height={260}
                    withDots={false}
                    withShadow={false}
                    withInnerLines
                    withOuterLines={false}
                    bezier
                    yAxisInterval={1}
                    chartConfig={{
                        backgroundGradientFrom: '#ffffff',
                        backgroundGradientTo: '#ffffff',

                        decimalPlaces: 2,

                        color: (opacity = 1) =>
                            `rgba(37, 99, 235, ${opacity})`,

                        labelColor: (opacity = 1) =>
                            `rgba(107, 114, 128, ${opacity})`,

                        propsForBackgroundLines: {
                            stroke: '#e5e7eb',
                        },

                        propsForLabels: {
                            fontSize: 11,
                        },
                    }}
                    style={styles.chart}
                />
            </View>

            {/* Live Data Panel */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                    Motion Details
                </Text>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>
                        X Motion
                    </Text>

                    <Text style={styles.dataValue}>
                        {(
                            data.accelerometer?.x ?? 0
                        ).toFixed(4)}
                    </Text>
                </View>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>
                        Y Motion
                    </Text>

                    <Text style={styles.dataValue}>
                        {(
                            data.accelerometer?.y ?? 0
                        ).toFixed(4)}
                    </Text>
                </View>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>
                        Z Motion
                    </Text>

                    <Text style={styles.dataValue}>
                        {(
                            data.accelerometer?.z ?? 0
                        ).toFixed(4)}
                    </Text>
                </View>
            </View>

            <Text style={styles.lastUpdated}>
                Last updated:{' '}
                {new Date(
                    data.timestamp
                ).toLocaleTimeString()}
            </Text>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb',
    },

    content: {
        paddingBottom: 32,
    },

    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f9fafb',
        padding: 24,
    },

    header: {
        backgroundColor: '#2563eb',
        padding: 24,
        paddingTop: 16,
        alignItems: 'center',
    },

    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ffffff',
        marginBottom: 4,
    },

    subtitle: {
        fontSize: 14,
        color: '#dbeafe',
    },

    connectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        marginTop: 12,
    },

    connectionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },

    connectionText: {
        fontSize: 14,
        color: '#ffffff',
        fontWeight: '600',
    },

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        padding: 16,
    },

    metricCard: {
        width: '48%',
        backgroundColor: '#ffffff',
        borderRadius: 16,
        padding: 18,
        marginBottom: 14,

        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
    },

    metricLabel: {
        fontSize: 13,
        color: '#6b7280',
        marginBottom: 8,
    },

    metricValue: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#111827',
    },

    chartCard: {
        marginHorizontal: 16,
        marginBottom: 16,
        backgroundColor: '#ffffff',
        borderRadius: 16,
        paddingVertical: 18,
        paddingHorizontal: 8,

        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
    },

    chartTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 16,
        paddingHorizontal: 12,
    },

    chart: {
        borderRadius: 16,
    },

    section: {
        marginHorizontal: 16,
        marginTop: 4,
        padding: 16,
        backgroundColor: '#ffffff',
        borderRadius: 16,

        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.08,
        shadowRadius: 4,
        elevation: 3,
    },

    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 12,
    },

    dataRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },

    dataLabel: {
        color: '#6b7280',
        fontSize: 15,
    },

    dataValue: {
        color: '#111827',
        fontSize: 15,
        fontWeight: '600',
    },

    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#4b5563',
        fontWeight: '600',
        textAlign: 'center',
    },

    errorTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ef4444',
        marginBottom: 8,
    },

    errorText: {
        fontSize: 16,
        color: '#6b7280',
        textAlign: 'center',
    },

    lastUpdated: {
        textAlign: 'center',
        color: '#6b7280',
        fontSize: 14,
        marginTop: 20,
    },
});