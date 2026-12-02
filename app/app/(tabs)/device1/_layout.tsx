import { TrackingTelemetryProvider } from '@/contexts/TrackingTelemetryContext';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { withLayoutContext } from 'expo-router';
import { Map, Move3D, Rotate3D, TableOfContents } from 'lucide-react-native';


const { Navigator } = createMaterialTopTabNavigator();

const TopTabs = withLayoutContext(Navigator);

export default function Device1Layout() {
    return (
		<TrackingTelemetryProvider>
			<TopTabs
				screenOptions={{
					tabBarScrollEnabled: false,
					tabBarIndicatorStyle: {
						backgroundColor: '#f59e0b',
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
					tabBarActiveTintColor: '#f59e0b',
					tabBarInactiveTintColor: '#6b7280',
					lazy: true,
					swipeEnabled: true,
				}}
			>
				<TopTabs.Screen
					name="overview"
					options={{
						title: 'Overview',
						tabBarIcon: () => <TableOfContents/>,
					}}
				/>

				<TopTabs.Screen
					name="mapScreen"
					options={{
						title: 'Map',
						tabBarIcon: () => <Map/>,
					}}
				/>

				<TopTabs.Screen
					name="motion"
					options={{
						title: 'Motion',
						tabBarIcon: () => <Move3D/>,
					}}
				/>

				<TopTabs.Screen
					name="orientation"
					options={{
						title: 'Orientation',
						tabBarIcon: () => <Rotate3D/>,
					}}
				/>
			</TopTabs>
		</TrackingTelemetryProvider>
    );
}