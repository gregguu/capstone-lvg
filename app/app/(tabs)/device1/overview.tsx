import { MY_DEVICE_ID } from "@/config/devices";
import { useAuth } from "@/contexts/AuthContext";
import { useTrackingTelemetry } from "@/contexts/TrackingTelemetryContext";
import { signalRService } from "@/services/signalr";
import { TelemetryReading } from "@/types/telemetry";
import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Pressable } from "react-native";

export default function overviewScreen() {
    const { user, signOut } = useAuth();
    // const [data, setData] = useState<TelemetryReading | null>(null);
    // const [history, setHistory] = useState<TelemetryReading[]>([]);
    // const [isLoading, setIsLoading] = useState(true);
    // const [error, setError] = useState<string | null>(null);
    // const [isConnected, setIsConnected] = useState(false);
    // const [connectionState, setConnectionState] = useState<
    //     'disconnected' | 'connecting' | 'connected' | 'error'
    // >('disconnected');

    const {
        data,
        isLoading,
        error,
        connectionState,
    } = useTrackingTelemetry();


    // Loading state
    if (isLoading && connectionState !== 'error') {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#3b82f6" />
                <Text style={styles.loadingText}>
                    Connecting to Tracking Subsystem...
                </Text>
                <Text style={styles.loadingHint}>
                    Make sure your device simulator is running
                </Text>
            </View>
        );
    }

    // Error state
    if (connectionState === 'error') {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.errorTitle}>⚠️ Connection Error</Text>
                <Text style={styles.errorMessage}>{error}</Text>
                <Text style={styles.errorHint}>
                    Check that:
                    {'\n'}• Device simulator is running
                    {'\n'}• Azure Function is deployed
                    {'\n'}• WebSocket connection is working
                    {'\n'}• MY_DEVICE_ID matches your simulator
                </Text>
            </View>
        );
    }

    // No data yet
    if (!data) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.noDataTitle}>📭 Waiting for Data</Text>
                <Text style={styles.noDataText}>
                    Listening for device: {MY_DEVICE_ID}
                </Text>
                <Text style={styles.noDataHint}>
                    Your device simulator should send data every 30 seconds.
                    {'\n\n'}
                    Check the console logs above to see if data is arriving.
                </Text>
            </View>
        );
    }
    
    return (
        <ScrollView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>Tracking Overview</Text>

                <Text style={styles.subtitle}>
                    {MY_DEVICE_ID}
                </Text>

                <View style={styles.connectionBadge}>
                    <View
                        style={[
                            styles.connectionDot,
                            {
                                backgroundColor: connectionState === 'connected'
                                    ? '#10b981'
                                    : '#ef4444',
                            },
                        ]}
                    />

                    <Text style={styles.connectionText}>
                        {connectionState === 'connected' ? 'Live Telemetry' : 'Disconnected'}
                    </Text>
                </View>
            </View>

            {/* Quick Stats */}
            <View style={styles.grid}>
                <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>Temperature</Text>
                    <Text style={styles.metricValue}>
                        {data.environment.temperature}°C
                    </Text>
                </View>

                <View style={styles.metricCard}>
                    <Text style={styles.metricLabel}>Humidity</Text>
                    <Text style={styles.metricValue}>
                        {data.environment.humidity}%
                    </Text>
                </View>
            </View>

            {/* GPS Card */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Location</Text>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>Latitude</Text>
                    <Text style={styles.dataValue}>
                        {data.gps.latitude.toFixed(6) ?? '--'}
                    </Text>
                </View>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>Longitude</Text>
                    <Text style={styles.dataValue}>
                        {data.gps.longitude.toFixed(6) ?? '--'}
                    </Text>
                </View>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>GPS Fix</Text>
                    <Text
                        style={[
                            styles.dataValue,
                            {
                                color: data.gps.fix
                                    ? '#10b981'
                                    : '#ef4444',
                            },
                        ]}
                    >
                        {data.gps.fix ? 'Connected' : 'No Fix'}
                    </Text>
                </View>
            </View>

            {/* Motion Card */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Motion</Text>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>X Axis</Text>
                    <Text style={styles.dataValue}>
                        {data.accelerometer.x}
                    </Text>
                </View>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>Y Axis</Text>
                    <Text style={styles.dataValue}>
                        {data.accelerometer.y}
                    </Text>
                </View>

                <View style={styles.dataRow}>
                    <Text style={styles.dataLabel}>Z Axis</Text>
                    <Text style={styles.dataValue}>
                        {data.accelerometer.z}
                    </Text>
                </View>
            </View>

            <Text style={styles.lastUpdated}>
                Last updated:{' '}
                {new Date(data.timestamp).toLocaleTimeString()}
            </Text>
            <Pressable
                style={{
                    backgroundColor: "#8b5cf6",
                    padding: 12,
                    borderRadius: 8,
                    marginTop: 16,
                    flex: 1,
                    alignItems: "center",
                }}
                onPress={signOut}
            >
                <Text>Logout</Text>
            </Pressable>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f9fafb',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f9fafb',
        padding: 24,
    },
    header: {
        backgroundColor: '#3b82f6',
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
    connectionStatus: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        paddingHorizontal: 16,
        paddingVertical: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderRadius: 20,
    },
    connectionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: 8,
    },
    connectionDotConnected: {
        backgroundColor: '#10b981',
    },
    connectionDotDisconnected: {
        backgroundColor: '#f59e0b',
    },
    connectionText: {
        fontSize: 14,
        color: '#ffffff',
        fontWeight: '600',
    },
    section: {
        margin: 16,
        padding: 16,
        backgroundColor: '#ffffff',
        borderRadius: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#1f2937',
        marginBottom: 12,
    },
    debugText: {
        fontFamily: 'monospace',
        fontSize: 12,
        color: '#4b5563',
        backgroundColor: '#f3f4f6',
        padding: 12,
        borderRadius: 8,
        marginBottom: 12,
    },
    instructionText: {
        fontSize: 14,
        color: '#6b7280',
        lineHeight: 20,
    },
    lastUpdated: {
        textAlign: 'center',
        color: '#6b7280',
        fontSize: 14,
        marginVertical: 16,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#6b7280',
        fontWeight: '600',
    },
    loadingHint: {
        marginTop: 8,
        fontSize: 14,
        color: '#9ca3af',
        textAlign: 'center',
    },
    errorTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#ef4444',
        marginBottom: 8,
    },
    errorMessage: {
        fontSize: 16,
        color: '#6b7280',
        textAlign: 'center',
        marginBottom: 16,
    },
    errorHint: {
        fontSize: 14,
        color: '#9ca3af',
        textAlign: 'center',
        lineHeight: 20,
    },
    noDataTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#6b7280',
        marginBottom: 8,
    },
    noDataText: {
        fontSize: 16,
        color: '#6b7280',
        textAlign: 'center',
        marginBottom: 16,
        fontFamily: 'monospace',
    },
    noDataHint: {
        fontSize: 14,
        color: '#9ca3af',
        textAlign: 'center',
        lineHeight: 20,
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
        shadowOffset: { width: 0, height: 2 },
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

    connectionBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 999,
        marginTop: 12,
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
});
