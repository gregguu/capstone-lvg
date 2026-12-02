import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../contexts/AuthContext';

function RootLayoutNav() {
	const { isLoggedIn, isLoading } = useAuth();
	const segments = useSegments();
	const router = useRouter();

	useEffect(() => {
		if (isLoading) return;

		const inAuthGroup = segments[0] === '(auth)';
		const inTabsGroup = segments[0] === '(tabs)';
		if (!isLoggedIn && !inAuthGroup) {
			// Redirect to login if not authenticated
			router.replace('/login');
		} else if (isLoggedIn && inAuthGroup) {
			// Redirect to tabs if authenticated
			router.replace('/(tabs)/device1');
		}
	}, [isLoggedIn, isLoading, segments]);

	return (
		<Stack>
						
			<Stack.Screen
				name="(auth)/login"
				options={{ headerShown: false }}
			/>
			
			<Stack.Protected guard={isLoggedIn}>	
				<Stack.Screen
					name="(tabs)"
					options={{
						headerShown: false,
					}}
				/>
			</Stack.Protected>
			{/* Old single-device dashboard - kept as reference */}
			{/* <Stack.Screen
				name="index"
				options={{
					title: 'IoT Dashboard',
					headerRight: () => {
						const { signOut, user } = useAuth();
						return (
							<Pressable
								onPress={() => signOut()}
								style={{ paddingHorizontal: 16 }}
							>
								<Text
									style={{ color: '#007AFF', fontSize: 16 }}
								>
									Logout ({user?.displayName})
								</Text>
							</Pressable>
						);
					},
				}}
			/> */}
		</Stack>
	);
}

export default function RootLayout() {
	return (
		<AuthProvider>
			<RootLayoutNav />
		</AuthProvider>
	);
}
