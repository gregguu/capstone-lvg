import { Tabs } from "expo-router";
import { Axis3D, LayoutDashboard, Map, Rotate3D } from "lucide-react-native";

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "Dashboard",
                    tabBarIcon: ({ color, size }) => (
                        <LayoutDashboard color={color} size={size} />
                    ),
                }}
            />

            <Tabs.Screen
                name="gps"
                options={{
                    title: "GPS",
                    tabBarIcon: ({ color, size }) => (
                        <Map color={color} size={size} />
                    ),
                }}
            />

            <Tabs.Screen
                name="orientation"
                options={{
                    title: "Orientation",
                    tabBarIcon: ({ color, size }) => {
                        <Rotate3D color={color} size={size} />
                    },
                }}
            />
        </Tabs>
    );
}