import { useEffect, useState } from "react";
import {
  ActivityIndicator,
	Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { TEAM_DEVICES } from "@/config/devices";
import { sendCommand } from "@/services/api";
import { DeviceCommand, RebootPlantGrowthDeviceCommand, SendPlantGrowthConfigCommand, GetPlantGrowthConfigCommand } from "@/types/commands";
import { usePlantGrowthTelemetry } from "@/contexts/PlantGrowthTelemetryContext";
import { useAuth } from "@/contexts/AuthContext";

export default function ConfigScreen() {
  const { isLoading, error, connectionState, isLive } = usePlantGrowthTelemetry();
  const [isExecutingCommand, setIsExecutingCommand] = useState(false);
  const { user } = useAuth();

  const [startHour, setStartHour] = useState("");
  const [endHour, setEndHour] = useState("");
  const [temperatureMin, setTemperatureMin] = useState("");
  const [temperatureMax, setTemperatureMax] = useState("");
  const [moistureMin, setMoistureMin] = useState("");
  const [moistureMax, setMoistureMax] = useState("");

  async function handleCommand(command: DeviceCommand) {
    if (isExecutingCommand) return; // ignore rapid re-tap
    
    if (!isLive) {
      Alert.alert('Offline', "Can't send commands while the device is offline.");
      return;
    }

    setIsExecutingCommand(true);
    try {
      let result = await sendCommand(TEAM_DEVICES.device2, command);

      let message = "";

      if (result.status >= 200 && result.status < 300) {
        message = "Success:"
      } else {
        message = "Failure:"
      }
      message += '\n' + (result.payload.details);

      Alert.alert(message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      Alert.alert('Command Failed', msg);
    } finally {
      // Small cooldown so IoT Hub has time to clear the previous method invocation
      setTimeout(() => setIsExecutingCommand(false), 800);
    }
  }

  async function sendConfig() {
    let payload = {};

    try {
      payload = {
        startHour: parseInt(startHour),
        endHour: parseInt(endHour),
        minTemp: parseFloat(temperatureMin),
        maxTemp: parseFloat(temperatureMax),
        minMoisture: parseFloat(moistureMin),
        maxMoisture: parseFloat(moistureMax),
        manualOverride: false,
      };
    } catch (err) {
      alert("Please enter valid numbers for all fields.");
      return;
    }

    await handleCommand({
      method: "config",
      payload,
    } as SendPlantGrowthConfigCommand);
  }

  useEffect(() => {
    async function getCurrentConfig() {
      try {
      let result = await sendCommand(TEAM_DEVICES.device2, {
        method: "getConfig",
        payload: {},
      } as GetPlantGrowthConfigCommand);

        if (result.payload) {
          setStartHour(result.payload.startHour.toString());
          setEndHour(result.payload.endHour.toString());
          setTemperatureMin(result.payload.minTemp.toString());
          setTemperatureMax(result.payload.maxTemp.toString());
          setMoistureMin(result.payload.minMoisture.toString());
          setMoistureMax(result.payload.maxMoisture.toString());
        }
      } catch (err) {
        console.error("Failed to fetch current config:", err);
      }
    }

    void getCurrentConfig();
  }, []);

  // Loading state
  if (isLoading && connectionState !== "error") {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#8b5cf6" />
        <Text style={styles.loadingText}>Connecting to Plant growth device...</Text>
        <Text style={styles.loadingHint}>
          Make sure your device is running
        </Text>
      </View>
    );
  }

  // Error state
  if (connectionState === "error") {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorTitle}>⚠️ Connection Error</Text>
        <Text style={styles.errorMessage}>{error}</Text>
        <Text style={styles.errorHint}>
          Check that:
          {"\n"}• Device is running
          {"\n"}• Azure Function is deployed
          {"\n"}• WebSocket connection is working
          {"\n"}• TEAM_DEVICES.device2 matches your device
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Plant Growth Device Configuration</Text>
        <Text style={styles.subtitle}>Device ID: {TEAM_DEVICES.device2}</Text>

        <View style={styles.connectionStatus}>
          <View
            style={[
              styles.connectionDot,
              connectionState === 'connected'
                ? styles.connectionDotConnected
                : styles.connectionDotDisconnected,
            ]}
          />
          <Text style={styles.connectionText}>
            {isLive ? "🔴 Live" : "⚠️ Disconnected"}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>UV Lamp Hours</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ ...styles.instructionText, width: "15%" }}>Start</Text>
          <TextInput
            style={{
              ...styles.instructionText,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              padding: 8,
              flex: 1,
            }}
            placeholder="1200 for noon"
            value={startHour}
            onChangeText={setStartHour}
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ ...styles.instructionText, width: "15%" }}>End</Text>
          <TextInput
            style={{
              ...styles.instructionText,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              padding: 8,
              flex: 1,
            }}
            placeholder="1200 for noon"
            value={endHour}
            onChangeText={setEndHour}
          />
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Temperature</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ ...styles.instructionText, width: "15%" }}>Max</Text>
          <TextInput
            style={{
              ...styles.instructionText,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              padding: 8,
              flex: 1,
            }}
            placeholder="Temp in Celsius"
            value={temperatureMax}
            onChangeText={setTemperatureMax}
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ ...styles.instructionText, width: "15%" }}>Min</Text>
          <TextInput
            style={{
              ...styles.instructionText,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              padding: 8,
              flex: 1,
            }}
            placeholder="Temp in Celsius"
            value={temperatureMin}
            onChangeText={setTemperatureMin}
          />
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Moisture</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ ...styles.instructionText, width: "15%" }}>Max</Text>
          <TextInput
            style={{
              ...styles.instructionText,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              padding: 8,
              flex: 1,
            }}
            placeholder="Ground moisture %"
            value={moistureMax}
            onChangeText={setMoistureMax}
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ ...styles.instructionText, width: "15%" }}>Min</Text>
          <TextInput
            style={{
              ...styles.instructionText,
              borderWidth: 1,
              borderColor: "#e5e7eb",
              padding: 8,
              flex: 1,
            }}
            placeholder="Ground moisture %"
            value={moistureMin}
            onChangeText={setMoistureMin}
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Actions</Text>
        <Pressable
          style={{
            backgroundColor: "#8b5cf6",
            padding: 12,
            borderRadius: 8,
            marginTop: 16,
            flex: 1,
            alignItems: "center",
          }}
          onPress={sendConfig}
        >
          <Text style={{ color: "#fff", fontWeight: "600" }}>
            Update Config
          </Text>
        </Pressable>
        {user?.role === "owner" && (
          <Pressable
            style={{
              backgroundColor: "#8b5cf6",
              padding: 12,
              borderRadius: 8,
              marginTop: 16,
              flex: 1,
              alignItems: "center",
            }}
            onPress={() => handleCommand({ method: "reboot", payload: {} } as RebootPlantGrowthDeviceCommand)}
          >
            <Text style={{ color: "#fff", fontWeight: "600" }}>Reboot</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f9fafb",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    padding: 24,
  },
  header: {
    backgroundColor: "#8b5cf6",
    padding: 24,
    paddingTop: 16,
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ffffff",
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#ede9fe",
  },
  connectionStatus: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 20,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  connectionDotConnected: {
    backgroundColor: "#10b981",
  },
  connectionDotDisconnected: {
    backgroundColor: "#f59e0b",
  },
  connectionText: {
    fontSize: 14,
    color: "#ffffff",
    fontWeight: "600",
  },
  section: {
    margin: 16,
    padding: 16,
    backgroundColor: "#ffffff",
    borderRadius: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 12,
  },
  debugText: {
    fontFamily: "monospace",
    fontSize: 12,
    color: "#4b5563",
    backgroundColor: "#f3f4f6",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: "#6b7280",
    lineHeight: 20,
  },
  lastUpdated: {
    textAlign: "center",
    color: "#6b7280",
    fontSize: 14,
    marginVertical: 16,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6b7280",
    fontWeight: "600",
  },
  loadingHint: {
    marginTop: 8,
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#ef4444",
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 16,
  },
  errorHint: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
    lineHeight: 20,
  },
  noDataTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#6b7280",
    marginBottom: 8,
  },
  noDataText: {
    fontSize: 16,
    color: "#6b7280",
    textAlign: "center",
    marginBottom: 16,
    fontFamily: "monospace",
  },
  noDataHint: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
    lineHeight: 20,
  },
});