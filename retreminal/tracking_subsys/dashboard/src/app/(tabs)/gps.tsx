import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { readSensor } from "@/helpers/api";
import GPSMap from "@/components/GPSMap";

export default function GPSScreen() {
    const [gps, setGps] = useState<any>(null);
    const [connected, setConnected] = useState(true);

    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                const res = await readSensor("2"); // GPS sensor
                setGps(res.value);
                setConnected(true);
            } catch (err) {
                console.log("GPS error:", err);
                setConnected(false);
            }
        }, 2000);

        return () => clearInterval(interval);
    }, []);

    if (!connected) {
        return (
            <View style={styles.center}>
                <Text style={styles.error}>GPS disconnected</Text>
            </View>
        );
    }

    if (!gps || !gps.fix) {
        return (
            <View style={styles.center}>
                <Text style={styles.waiting}>Waiting for GPS fix...</Text>
            </View>
        );
    }
    // Web-only display for map support
    if (Platform.OS === "web") {
        return (
            <div style={{ width: "100%", height: "100%" }}>
                <GPSMap lat={gps.latitude} lon={gps.longitude} />
            </div>
        );
    }
    // fallback text display
    return (
        <View style={styles.container}>
            <Text style={styles.title}>GPS Coordinates</Text>

            <Text style={styles.coord}>
                Latitude: {gps.latitude}°
            </Text>

            <Text style={styles.coord}>
                Longitude: {gps.longitude}°
            </Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#4f31bd",
        justifyContent: "center",
        alignItems: "center",
    },
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#4f31bd",
    },
    title: {
        fontSize: 24,
        color: "#fff",
        marginBottom: 20,
    },
    coord: {
        fontSize: 18,
        color: "#fff",
        marginBottom: 10,
    },
    waiting: {
        color: "#facc15",
        fontSize: 20,
    },
    error: {
        color: "#ef4444",
        fontSize: 20,
    },
});