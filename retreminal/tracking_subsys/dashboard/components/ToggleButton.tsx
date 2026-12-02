import { TouchableOpacity, Text } from "react-native";

interface Props {
    label: string,
    state: string,
    onPress: () => void
}

export default function ToggleButton({ label, state, onPress }: Props) {
    return (
        <TouchableOpacity
            onPress={onPress}
            style={{
                padding: 16,
                borderRadius: 12,
                backgroundColor: state === "on" ? "#4ade80" : "#374151",
                marginBottom: 10,
            }}
        >
            <Text style={{ color: "white", fontWeight: "bold" }}>
                {label}: {state.toUpperCase()}
            </Text>
        </TouchableOpacity>
    );
}