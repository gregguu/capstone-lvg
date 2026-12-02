import { useEffect, useState } from "react";
import { controlDevice, readSensor } from "@/helpers/api";
import { StyleSheet, Text, View, ScrollView, Pressable } from "react-native";
import ToggleButton from "@/components/ToggleButton";
import { useWindowDimensions } from "react-native";

import { VictoryChart, VictoryLine, VictoryTheme } from "victory";

import { Droplet, Thermometer, TriangleAlert } from "lucide-react-native";

export default function Dashboard() {
    const [isConnected, setIsConnected] = useState(true);
    const [overlayVisible, setOverlayVisible] = useState(false);
    const [hasDismissedOverlay, setHasDismissedOverlay] = useState(false);

    const [accel, setAccel] = useState<any>(null);

    const [temperature, setTemperature] = useState(0);
    const [humidity, setHumidity] = useState(0);

    const [tempHistory, setTempHistory] = useState<{ value: number; date: Date }[]>([]);
    const [humidityHistory, setHumidityHistory] = useState<{ value: number; date: Date }[]>([]);

    useEffect(() => {
        const interval = setInterval(async () => {
            try {
                const temp = await readSensor("0");
                const hum = await readSensor("1");
                // added accelerometer read
                const acc = await readSensor("3");



                const tempValue = parseFloat(temp.value);
                const humValue = parseFloat(hum.value);

                setTemperature(tempValue);
                setHumidity(humValue);
                // added accelerometer read
                setAccel(acc.value);

                setTempHistory((prev) => [
                    ...prev.slice(-20),
                    {
                        value: tempValue,
                        date: new Date(),
                    },
                ]);

                setHumidityHistory((prev) => [
                    ...prev.slice(-20),
                    {
                        value: humValue,
                        date: new Date(),
                    },
                ]);

                setIsConnected(true);
                setOverlayVisible(false);
                setHasDismissedOverlay(false);
            } catch (error) {
                console.log("Sensor error:", error);

                setIsConnected(false);
                // Only show overlay if user hasn't dismissed it
                if (!hasDismissedOverlay) {
                    setOverlayVisible(true);
                }
            }
        }, 2000);

        return () => clearInterval(interval)
    }, [hasDismissedOverlay]);

    // Format data for Victory
    const temperatureChartData = tempHistory.map((point) => ({
        x: point.date,
        y: point.value,
    }));

    const humidityChartData = humidityHistory.map((point) => ({
        x: point.date,
        y: point.value,
    }));

    const { width, height } = useWindowDimensions();
    const HEADER_HEIGHT = 200;
    const availableHeight = height - HEADER_HEIGHT;
    const chartHeight = availableHeight / 2 - 30;

    return (
        <View style={styles.container}>

            {/* HEADER */}
            <View style={{
                backgroundColor: "#a899e6",
                padding: 20,
                borderBottomWidth: 2,
                borderColor: "#444",
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center"
            }}>
                <Text style={{ fontSize: 28, fontWeight: "bold" }}>
                    ReTerminal Device Dashboard
                </Text>
                {(!isConnected && !overlayVisible) && (
                    <TriangleAlert width={40} height={40} color={"#bd2121"} />
                )}

            </View>

            <View style={{ flex: 1, flexDirection: "row", padding: 10, width: "100%" }}>

                {/* LEFT PANEL */}
                <View style={{ width: 250, gap: 20, backgroundColor: "#ffffff", padding: 10 }}>

                    {/* ACCEL AXES */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Accelerometer</Text>

                        {accel ? (
                            <>
                                <Text style={{ color: "#ef4444" }}>X: {accel.x} g</Text>
                                <Text style={{ color: "#22c55e" }}>Y: {accel.y} g</Text>
                                <Text style={{ color: "#3b82f6" }}>Z: {accel.z} g</Text>
                            </>
                        ) : (
                            <Text>Loading...</Text>
                        )}
                    </View>

                    {/* MOTION STATUS */}
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Motion</Text>

                        {accel ? (
                            <>
                                <Text>Magnitude: {accel.magnitude} g</Text>
                                <Text>
                                    Status: {Math.abs(accel.magnitude - 1) < 0.1 ? "Stable" : "Moving"}
                                </Text>
                            </>
                        ) : (
                            <Text>Loading...</Text>
                        )}
                    </View>

                </View>

                {/* RIGHT PANEL */}

                {isConnected ? (
                    <>
                        <ScrollView style={{ flex: 1 }}>
                            <View style={{ flex: 1, marginLeft: 20, gap: 20 }}>

                                {/* TEMPERATURE PANEL */}
                                <View style={styles.panel}>
                                    <View style={styles.row}>
                                        <Thermometer size={28} color="red" />
                                        <Text style={styles.panelTitle}>
                                            Temperature: {temperature.toFixed(1)}°C
                                        </Text>
                                    </View>

                                    <VictoryChart
                                        theme={VictoryTheme.clean}
                                        scale={{ x: "time" }}
                                        domain={{ y: [10, 40] }}
                                        width={width - 320}
                                        height={Math.max(chartHeight, 200)}
                                    >
                                        <VictoryLine
                                            data={temperatureChartData}
                                            interpolation="monotoneX"
                                            style={{ data: { stroke: "#ef4444" } }}
                                        />
                                    </VictoryChart>
                                </View>

                                {/* HUMIDITY PANEL */}
                                <View style={styles.panel}>
                                    <View style={styles.row}>
                                        <Droplet size={28} color="#2563eb" />
                                        <Text style={styles.panelTitle}>
                                            Humidity: {humidity.toFixed(1)}%
                                        </Text>
                                    </View>

                                    <VictoryChart
                                        theme={VictoryTheme.clean}
                                        scale={{ x: "time" }}
                                        domain={{ y: [10, 100] }}
                                        width={width - 320}
                                        height={Math.max(chartHeight, 200)}
                                    >
                                        <VictoryLine
                                            data={humidityChartData}
                                            interpolation="monotoneX"
                                            style={{ data: { stroke: "#3b82f6" } }}
                                        />
                                    </VictoryChart>
                                </View>
                            </View>
                        </ScrollView>
                    </>
                ) : (
                    <View style={styles.disconnectedContainer}>
                        <Text style={styles.disconnectedText}>
                            Device connection lost...
                        </Text>
                    </View>
                )}
            </View>
            {overlayVisible && (
                <View style={styles.overlay}>
                    <TriangleAlert size={48} color="white" />

                    <Text style={styles.overlayText}>
                        Device Connection Timed Out
                    </Text>

                    <Pressable
                        style={styles.dismissButton}
                        onPress={() => {
                            setOverlayVisible(false);
                            setHasDismissedOverlay(true);
                        }}
                    >
                        <Text style={{ color: "#fff", fontWeight: "bold" }}>
                            Dismiss
                        </Text>
                    </Pressable>
                </View>
            )}
        </View>

    );
}



export const styles = StyleSheet.create({
    container: {
        flex: 1,
        width: "100%",
        minHeight: "20%",
        backgroundColor: "#4f31bd",
        alignSelf: "stretch"
    },

    card: {
        backgroundColor: "#fde68a",
        padding: 15,
        borderRadius: 20,
    },

    cardTitle: {
        fontWeight: "bold",
        marginBottom: 5,
    },

    panel: {
        backgroundColor: "#e0e7ff",
        padding: 15,
        marginRight: 10,
        borderRadius: 20,
    },

    panelTitle: {
        fontSize: 16,
        marginLeft: 10,
    },

    row: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 10,
    },

    overlay: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(220, 38, 38, 0.65)", // red overlay
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
    },

    overlayText: {
        color: "#fff",
        fontSize: 24,
        fontWeight: "bold",
    },

    disconnectedContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },

    disconnectedText: {
        fontSize: 28,
        color: "#e4e4e4",
    },

    dismissButton: {
        marginTop: 20,
        paddingVertical: 10,
        paddingHorizontal: 20,
        backgroundColor: "rgba(0,0,0,0.3)",
        borderRadius: 10,
    },
});