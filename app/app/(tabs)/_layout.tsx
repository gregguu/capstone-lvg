import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { DraftingCompass, Leaf, Lock } from "lucide-react-native";

/**
 * Tab Layout for Team Devices
 *
 * INSTRUCTIONS:
 * - Each student gets one tab for their device
 * - Tab icons and labels should match your device type
 * - All tabs are protected by authentication
 *
 * TODO: Customize tab labels and icons for your devices
 */
export default function TabLayout() {
	const { user } = useAuth();

	// Redirect to login if not authenticated
	if (!user) {
		return null;
	}

	return (
		<Tabs
			screenOptions={{
				headerShown: true,
				tabBarActiveTintColor: '#3b82f6',
				tabBarInactiveTintColor: '#9ca3af',
			}}
		>
			{/* TODO: Student 1 - Customize label and icon for your device */}
			<Tabs.Screen
				name="device1"
				options={{
					title: 'Tracking',
					tabBarLabel: 'Tracking',
					tabBarIcon: () => <DraftingCompass/>,
					headerTitle: 'Tracking Monitor',
				}}
			/>

			{/* TODO: Student 2 - Customize label and icon for your device */}
			<Tabs.Screen
				name="device2"
				options={{
					title: 'Plant Growth',
					tabBarLabel: 'Plant Growth',
					tabBarIcon: () => <Leaf/>,
					headerTitle: 'Plant Growth Monitor',
				}}
			/>

			{/* Student 3 (Greg) - Security subsystem */}
			<Tabs.Screen
				name="device3"
				options={{
					title: 'Security',
					tabBarLabel: 'Security',
					tabBarIcon: () => <Lock/>,
					headerTitle: 'Security Monitor',
					// href: null, // Uncomment this line if you're a 2-person team
				}}
			/>
		</Tabs>
	);
}
