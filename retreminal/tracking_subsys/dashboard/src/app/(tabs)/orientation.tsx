import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { readSensor } from "@/helpers/api";
// import { Platform } from "react-native"

// let Orientation3D: any = null;
// if (Platform.OS === "web") {
//     Orientation3D = require("@/components/Orientation3D").default
// }
// import Orientation3D from "@/components/Orientation3D";

export default function OrientationScreen() {
    const [accel, setAccel] = useState<any>(null);
    const [connected, setConnected] = useState(true);

    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                const res = await readSensor("3"); // Accelerometer
                setAccel(res.value);
                setConnected(true);
            } catch (err) {
                console.log("Accel error:", err);
                setConnected(false);
            }
        }, 200);

        return () => clearInterval(interval);
    }, []);

    if (!connected) {
        return (
            <View style={styles.center}>
                <Text style={styles.error}>Accelerometer disconnected</Text>
            </View>
        );
    }
    const iframeRef = useRef<any>(null);

    useEffect(() => {
        if (!accel || !iframeRef.current) return;

        iframeRef.current.contentWindow.postMessage(
            {
                type: "accel",
                payload: accel,
            },
            "*"
        );
    }, [accel]);

    return (
        <View style={styles.container}>
            {/* LEFT: 2D TILT */}
            <View style={styles.card}>
                <Text style={styles.title}>2D Tilt Visualizer</Text>

                {accel && (
                    <Tilt2D x={accel.x} y={accel.y} />
                )}
            </View>

            {/* RIGHT: FUTURE 3D */}
            <View style={styles.card}>
                <Text style={styles.title}>3D Orientation Visualizer</Text>

                <iframe
                    ref={iframeRef}
                    src="http://100.100.7.28:5173"
                    style={{
                        width: "100%",
                        height: 300,
                        border: "none",
                        borderRadius: 12,
                        backgroundColor: "#111",
                    }}
                />
            </View>
        </View>
    );
}

function Tilt2D({ x, y }: { x: number; y: number }) {
    const SIZE = 200;
    const DOT_SIZE = 20;

    // Clamp values to avoid extreme jumps
    const clamp = (val: number, min: number, max: number) =>
        Math.max(min, Math.min(max, val));

    // Normalize g values (-1 → 1 range roughly)
    const normX = clamp(x, -1, 1);
    const normY = clamp(y, -1, 1);

    // Convert to pixel position
    const posX = ((normX + 1) / 2) * (SIZE - DOT_SIZE);
    const posY = ((-normY + 1) / 2) * (SIZE - DOT_SIZE); // invert Y

    return (
        <View style={[styles.tiltBox, { width: SIZE, height: SIZE }]}>
            <View
                style={[
                    styles.dot,
                    {
                        left: posX,
                        top: posY,
                    },
                ]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        flexDirection: "row",
        padding: 20,
        backgroundColor: "#4f31bd",
        gap: 20,
    },

    card: {
        flex: 1,
        backgroundColor: "#ffffff",
        borderRadius: 20,
        padding: 20,
        alignItems: "center",
        justifyContent: "center",
    },

    title: {
        fontSize: 18,
        fontWeight: "bold",
        marginBottom: 20,
    },

    tiltBox: {
        backgroundColor: "#e5e7eb",
        borderRadius: 10,
        position: "relative",
        overflow: "hidden",
    },

    dot: {
        position: "absolute",
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: "#ef4444",
    },

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#4f31bd",
    },

    error: {
        color: "#ef4444",
        fontSize: 20,
    },
});