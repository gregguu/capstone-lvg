import { Stack } from "expo-router";
import "leaflet/dist/leaflet.css";



export default function RootLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
            }}
        >
            <Stack.Screen name="(tabs)" />
        </Stack>
    )
}