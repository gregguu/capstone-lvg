import { PlantGrowthTelemetryProvider } from '@/contexts/PlantGrowthTelemetryContext';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import { Settings, ListCheck } from 'lucide-react-native';


const { Navigator } = createMaterialTopTabNavigator();

const TopTabs = withLayoutContext(Navigator);

export default function Device2Layout() {
    return (
		<PlantGrowthTelemetryProvider>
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
					name="telemetry"
					options={{
						title: 'Telemetry',
						tabBarIcon: () => <ListCheck/>,
					}}
				/>

				<TopTabs.Screen
					name="config"
					options={{
						title: 'Config',
						tabBarIcon: () => <Settings/>,
					}}
				/>
			</TopTabs>
		</PlantGrowthTelemetryProvider>
    );
}
