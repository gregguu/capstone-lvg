import { useMemo } from 'react';

import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
} from 'react-native';

import { Canvas } from '@react-three/fiber/native';

import { useFrame } from '@react-three/fiber';

import { useTrackingTelemetry } from '@/contexts/TrackingTelemetryContext';

function OrientationCube({
    pitch,
    roll,
}: {
    pitch: number;
    roll: number;
}) {
    useFrame((state) => {
        // optional animation hook
    });

    return (
        <mesh
            rotation={[
                pitch * (Math.PI / 180),
                0,
                roll * (Math.PI / 180),
            ]}
        >
            <boxGeometry args={[2, 0.6, 1]} />

            <meshStandardMaterial color="#3b82f6" />
        </mesh>
    );
}

export default function OrientationScreen() {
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
                <ActivityIndicator
                    size="large"
                    color="#3b82f6"
                />

                <Text style={styles.loadingText}>
                    Connecting to orientation subsystem...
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

    // No telemetry yet
    if (!data) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.loadingText}>
                    Waiting for orientation telemetry...
                </Text>
            </View>
        );
    }

    const accel = data.accelerometer;

    const pitch =
        Math.atan2(
            accel.y,
            Math.sqrt(
                accel.x * accel.x +
                    accel.z * accel.z
            )
        ) *
        (180 / Math.PI);

    const roll =
        Math.atan2(
            -accel.x,
            accel.z
        ) *
        (180 / Math.PI);

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.title}>
                    Orientation Visualizer
                </Text>

                <Text style={styles.subtitle}>
                    Live 3D Accelerometer Orientation
                </Text>
            </View>

            {/* 3D Scene */}
            <View style={styles.canvasContainer}>
                <Canvas camera={{ position: [0, 0, 5] }}>
                    <ambientLight intensity={1} />

                    <directionalLight
                        position={[2, 2, 2]}
                    />

                    <OrientationCube
                        pitch={pitch}
                        roll={roll}
                    />
                </Canvas>
            </View>

            {/* Telemetry Card */}
            <View style={styles.card}>
                <Text style={styles.cardTitle}>
                    Orientation Data
                </Text>

                <View style={styles.row}>
                    <Text style={styles.label}>
                        Pitch
                    </Text>

                    <Text style={styles.value}>
                        {pitch}°
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>
                        Roll
                    </Text>

                    <Text style={styles.value}>
                        {roll}°
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>
                        X
                    </Text>

                    <Text style={styles.value}>
                        {accel.x}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>
                        Y
                    </Text>

                    <Text style={styles.value}>
                        {accel.y}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>
                        Z
                    </Text>

                    <Text style={styles.value}>
                        {accel.z}
                    </Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>
                        Magnitude
                    </Text>

                    <Text style={styles.value}>
                        {accel.magnitude}
                    </Text>
                </View>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f3f4f6',
    },

    header: {
        backgroundColor: '#3b82f6',
        paddingTop: 18,
        paddingBottom: 20,
        alignItems: 'center',
    },

    title: {
        color: '#ffffff',
        fontSize: 24,
        fontWeight: 'bold',
    },

    subtitle: {
        color: '#dbeafe',
        marginTop: 4,
    },

    canvasContainer: {
        flex: 1,
        margin: 16,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#111827',
    },

    card: {
        backgroundColor: '#ffffff',
        marginHorizontal: 16,
        marginBottom: 20,
        borderRadius: 18,
        padding: 18,

        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 8,

        elevation: 5,
    },

    cardTitle: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 16,
        color: '#111827',
    },

    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },

    label: {
        color: '#6b7280',
        fontSize: 15,
    },

    value: {
        color: '#111827',
        fontWeight: '600',
        fontSize: 15,
    },

    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },

    loadingText: {
        marginTop: 12,
        fontSize: 16,
        color: '#6b7280',
        textAlign: 'center',
    },

    errorTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#ef4444',
        marginBottom: 8,
    },

    errorText: {
        color: '#6b7280',
        textAlign: 'center',
    },
});