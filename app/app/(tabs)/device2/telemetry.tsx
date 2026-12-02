import { TEAM_DEVICES } from "@/config/devices";
import { useAuth } from "@/contexts/AuthContext";
import { usePlantGrowthTelemetry } from "@/contexts/PlantGrowthTelemetryContext";
import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View
} from "react-native";
import { sendCommand } from "@/services/api";
import { DeviceCommand, SwitchPlantGrowthTelemetryModeCommand, PlantGrowthActuatorCommand } from "@/types/commands";
import { useState } from "react";

export default function TelemetryScreen() {
  const { user, signOut } = useAuth();

  const { data, isLoading, error, connectionState, history, isLive } = usePlantGrowthTelemetry();
  const [isExecutingCommand, setIsExecutingCommand] = useState(false);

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
  
        if (!(command.method === 'control_actuator' && (result.status >= 200 && result.status < 300))) {
          Alert.alert(message);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        Alert.alert('Command Failed', msg);
      } finally {
        // Small cooldown so IoT Hub has time to clear the previous method invocation
        setTimeout(() => setIsExecutingCommand(false), 800);
      }
    }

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

  // No data yet
  if (!data) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.noDataTitle}>📭 Waiting for Data</Text>
        <Text style={styles.noDataText}>
          Listening for device: {TEAM_DEVICES.device2}
        </Text>
        <Text style={styles.noDataHint}>
          Your device should send data at regular intervals.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Plant Growth Device Monitor</Text>
        <Text style={styles.subtitle}>Device ID: {TEAM_DEVICES.device2}</Text>

        {/* Connection Status */}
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
        <Text style={styles.sectionTitle}>📊 Sensors</Text>
        <Text style={styles.instructionText}>
          🌡 Temperature: {data.temperature}°C
        </Text>
        <Text style={styles.instructionText}>
          💧 Soil Moisture: {data.moisturePercent}%
        </Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Actuators</Text>
        { user?.role !== 'owner' && <>
          <Text style={styles.instructionText}>
            💡 UV Lamp: {data.lampOn ? "✅" : "❌"}
          </Text>
          <Text style={styles.instructionText}>
            💧 Water Pump: {data.pumpOn ? "✅" : "❌"}
          </Text>
          <Text style={styles.instructionText}>
            💨 Fan: {data.fanOn ? "✅" : "❌"}
          </Text>
          <Text style={styles.instructionText}>
            🔥 Heating Coil: {data.coilOn ? "✅" : "❌"}
          </Text>
        </>}
        { user?.role === 'owner' && <>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{...styles.instructionText, width: "50%"}}>
              💡 UV Lamp: 
            </Text>
            { !isExecutingCommand && (
            <Pressable
              style={{
                backgroundColor: data.lampOn ? "#8b5cf6" : "#ffffff",
                borderColor: "#8b5cf6",
                borderWidth: 2,
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center"
              }}
              onPress={() => handleCommand({
                method: "control_actuator",
                payload: {
                  action: "UV_LAMP",
                  value: data.lampOn ? "0" : "1"
                }
              } as PlantGrowthActuatorCommand)}
            >
              <Text style={{ color: data.lampOn ? "#ffffff" : "#8b5cf6", fontWeight: "600" }}>{data.lampOn ? "On" : "Off"}</Text>
            </Pressable>
            )}

            { isExecutingCommand && (
              <View style={{ width: "50%", padding: 22 }}>
              <ActivityIndicator size="small" color="#8b5cf6" />
              </View>
            )}
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{...styles.instructionText, width: "50%"}}>
              💧 Water Pump: 
            </Text>
            { !isExecutingCommand && (
            <Pressable
              style={{
                backgroundColor: data.pumpOn ? "#8b5cf6" : "#ffffff",
                borderColor: "#8b5cf6",
                borderWidth: 2,
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center"
              }}
              onPress={() => handleCommand({
                method: "control_actuator",
                payload: {
                  action: "WATER_PUMP",
                  value: data.pumpOn ? "0" : "1"
                }
              } as PlantGrowthActuatorCommand)}
            >
              <Text style={{ color: data.pumpOn ? "#ffffff" : "#8b5cf6", fontWeight: "600" }}>{data.pumpOn ? "On" : "Off"}</Text>
            </Pressable>
            )}

            { isExecutingCommand && (
              <View style={{ width: "50%", padding: 22 }}>
              <ActivityIndicator size="small" color="#8b5cf6" />
              </View>
            )}
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{...styles.instructionText, width: "50%"}}>
              💨 Fan: 
            </Text>
            { !isExecutingCommand && (
            <Pressable
              style={{
                backgroundColor: data.fanOn ? "#8b5cf6" : "#ffffff",
                borderColor: "#8b5cf6",
                borderWidth: 2,
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center"
              }}
              onPress={() => handleCommand({
                method: "control_actuator",
                payload: {
                  action: "FAN",
                  value: data.fanOn ? "0" : "1"
                }
              } as PlantGrowthActuatorCommand)}
            >
              <Text style={{ color: data.fanOn ? "#ffffff" : "#8b5cf6", fontWeight: "600" }}>{data.fanOn ? "On" : "Off"}</Text>
            </Pressable>
            )}

            { isExecutingCommand && (
              <View style={{ width: "50%", padding: 22 }}>
              <ActivityIndicator size="small" color="#8b5cf6" />
              </View>
            )}
          </View>

          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{...styles.instructionText, width: "50%"}}>
              🔥 Heating Coil: 
            </Text>
            { !isExecutingCommand && (
            <Pressable
              style={{
                backgroundColor: data.coilOn ? "#8b5cf6" : "#ffffff",
                borderColor: "#8b5cf6",
                borderWidth: 2,
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center"
              }}
              onPress={() => handleCommand({
                method: "control_actuator",
                payload: {
                  action: "HEATING_COIL",
                  value: data.coilOn ? "0" : "1"
                }
              } as PlantGrowthActuatorCommand)}
            >
              <Text style={{ color: data.coilOn ? "#ffffff" : "#8b5cf6", fontWeight: "600" }}>{data.coilOn ? "On" : "Off"}</Text>
            </Pressable>
            )}

            { isExecutingCommand && (
              <View style={{ width: "50%", padding: 22 }}>
              <ActivityIndicator size="small" color="#8b5cf6" />
              </View>
            )}
          </View>
        </>}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Actions</Text>

        {user?.role === "owner" && !isExecutingCommand && (
          <>
            <Pressable
              style={{
                backgroundColor: "#8b5cf6",
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center",
              }}
              onPress={() => handleCommand({
                method: 'switchTelemetryMode',
                payload: {
                  mode: 'normal'
                }
              } as SwitchPlantGrowthTelemetryModeCommand
              )}
            >
              <Text style={{ color: "#fff", fontWeight: "600" }}>Normal Telemetry</Text>
            </Pressable>

            <Pressable
              style={{
                backgroundColor: "#8b5cf6",
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center",
              }}
              onPress={() => handleCommand({
                method: 'switchTelemetryMode',
                payload: {
                  mode: 'fast'
                }
              } as SwitchPlantGrowthTelemetryModeCommand
              )}
            >
              <Text style={{ color: "#fff", fontWeight: "600" }}>Fast Telemetry</Text>
            </Pressable>

            <Pressable
              style={{
                backgroundColor: "#8b5cf6",
                padding: 12,
                borderRadius: 8,
                marginTop: 16,
                flex: 1,
                alignItems: "center",
              }}
              onPress={() => handleCommand({
                method: 'switchTelemetryMode',
                payload: {
                  mode: 'turbo'
                }
              } as SwitchPlantGrowthTelemetryModeCommand
              )}
            >
              <Text style={{ color: "#fff", fontWeight: "600" }}>Turbo Telemetry</Text>
            </Pressable>
          </>
        )}

        {user?.role === "owner" && isExecutingCommand && (
          <ActivityIndicator size="large" color="#8b5cf6" />
        )}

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
          <Text style={{ color: "#fff", fontWeight: "600" }}>Logout</Text>
        </Pressable>
      </View>

      {history.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 History</Text>
          <Text style={styles.instructionText}>
            History length: {history.length} readings
            {"\n\n"}
            Optional: Add LineChart here if you need visualization.
            {"\n"}Skip this if your device doesn't need charts.
          </Text>
        </View>
      )}

      {/* Last Updated */}
      <Text style={styles.lastUpdated}>
        🕒 Last updated: {new Date(data.timestamp).toLocaleTimeString()}
      </Text>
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
