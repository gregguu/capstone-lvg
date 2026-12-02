import { useMemo } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

import { MY_DEVICE_ID } from '@/config/devices';
import { useTrackingTelemetry } from '@/contexts/TrackingTelemetryContext';
import { useAuth } from '@/contexts/AuthContext';

export default function MapScreen() {
    const {
        data,
        history,
        isLoading,
        error,
        connectionState,
    } = useTrackingTelemetry();
    const { user } = useAuth();

    // Convert telemetry history into GPS path
    const routeCoordinates = useMemo(() => {
        return history
            .filter((r) => r?.gps?.latitude && r?.gps?.longitude)
            .map((r) => ({
                latitude: r.gps.latitude,
                longitude: r.gps.longitude,
            }));
    }, [history]);

    // Loading state
    if (isLoading && connectionState !== 'error') {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2563eb" />
                <Text style={styles.loadingText}>
                    Connecting to tracking subsystem...
                </Text>
            </View>
        );
    }

    // Error state
    if (connectionState === 'error') {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.errorTitle}>⚠️ Connection Error</Text>
                <Text style={styles.errorText}>{error}</Text>
            </View>
        );
    }

    // No data yet
    if (!data) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.loadingText}>
                    Waiting for GPS telemetry...
                </Text>
                <Text style={styles.errorText}>
                    Listening for: {MY_DEVICE_ID}
                </Text>
            </View>
        );
    }

    if(user?.role === 'technician') {
        return (
            <View style={styles.container}>
                <Text>
                    Technicians do not have access to the hydroponics location
                </Text>
            </View>
        )
    }

    return (
        <View style={styles.container}>
            {/* Map */}
            <MapView
                provider={PROVIDER_GOOGLE}
                style={styles.map}
                showsCompass
                showsScale
                initialRegion={{
                    latitude: data.gps.latitude,
                    longitude: data.gps.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                }}
                region={{
                    latitude: data.gps.latitude,
                    longitude: data.gps.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                }}
            >
                {/* Live marker */}
                <Marker
                    coordinate={{
                        latitude: data.gps.latitude,
                        longitude: data.gps.longitude,
                    }}
                    title="Tracking Device"
                    description={MY_DEVICE_ID}
                />

                {/* Path history */}
                {routeCoordinates.length > 1 && (
                    <Polyline
                        coordinates={routeCoordinates}
                        strokeWidth={4}
                        strokeColor="#2563eb"
                    />
                )}
            </MapView>

            {/* Overlay telemetry card */}
            <View style={styles.overlayCard}>
                <Text style={styles.overlayTitle}>Live Tracking</Text>

                <View style={styles.row}>
                    <Text style={styles.label}>Lat</Text>
                    <Text style={styles.value}>
                        {(data.gps?.latitude ?? 0).toFixed(6)}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Lon</Text>
                    <Text style={styles.value}>
                        {(data.gps?.longitude ?? 0).toFixed(6)}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>GPS Fix</Text>
                    <Text
                        style={[
                            styles.value,
                            { color: data.gps.fix ? '#10b981' : '#ef4444' },
                        ]}
                    >
                        {data.gps.fix ? 'Connected' : 'No Fix'}
                    </Text>
                </View>


                <View style={styles.row}>
                    <Text style={styles.label}>Motion</Text>
                    <Text style={styles.value}>
                        {(data.accelerometer?.magnitude ?? 0).toFixed(2)}
                    </Text>
                </View>

                <Text style={styles.timestamp}>
                    Updated: {new Date(data.timestamp).toLocaleTimeString()}
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },

    map: {
        flex: 1,
    },

    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f3f4f6',
        padding: 24,
    },

    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#4b5563',
        fontWeight: '600',
        textAlign: 'center',
    },

    errorTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#ef4444',
        marginBottom: 8,
    },

    errorText: {
        color: '#6b7280',
        textAlign: 'center',
    },

    overlayCard: {
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 24,

        backgroundColor: 'rgba(255,255,255,0.95)',
        borderRadius: 16,
        padding: 16,

        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 10,
        elevation: 6,
    },

    overlayTitle: {
        fontSize: 16,
        fontWeight: '700',
        marginBottom: 10,
        color: '#111827',
    },

    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 6,
    },

    label: {
        color: '#6b7280',
    },

    value: {
        fontWeight: '600',
        color: '#111827',
    },

    timestamp: {
        marginTop: 10,
        fontSize: 12,
        color: '#9ca3af',
        textAlign: 'center',
    },
});