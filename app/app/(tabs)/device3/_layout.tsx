import { SecurityTelemetryProvider } from '@/contexts/SecurityTelemetryContext';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import { Lock, History, Fingerprint } from 'lucide-react-native';


const { Navigator } = createMaterialTopTabNavigator();

const TopTabs = withLayoutContext(Navigator);

export default function Device3Layout() {
    return (
		<SecurityTelemetryProvider>
			<TopTabs
				screenOptions={{
					tabBarScrollEnabled: false,
					tabBarIndicatorStyle: {
						backgroundColor: '#dc2626',
						height: 3,
					},
					tabBarStyle: {
						backgroundColor: '#ffffff',
						elevation: 0,
						shadowOpacity: 0,
						borderBottomWidth: 1,
						borderBottomColor: '#e5e7eb',
					},
					tabBarLabelStyle: {
						fontSize: 13,
						fontWeight: '700',
						textTransform: 'none',
					},
					tabBarActiveTintColor: '#dc2626',
					tabBarInactiveTintColor: '#6b7280',
					lazy: true,
					swipeEnabled: true,
				}}
			>
				<TopTabs.Screen
					name="live"
					options={{
						title: 'Live',
						tabBarIcon: () => <Lock/>,
					}}
				/>

				<TopTabs.Screen
					name="history"
					options={{
						title: 'History',
						tabBarIcon: () => <History/>,
					}}
				/>

				<TopTabs.Screen
					name="fingerprints"
					options={{
						title: 'Prints',
						tabBarIcon: () => <Fingerprint/>,
					}}
				/>
			</TopTabs>
		</SecurityTelemetryProvider>
    );
}
