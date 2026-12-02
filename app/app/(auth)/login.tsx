import { useState } from 'react';
import {
	View,
	Text,
	TextInput,
	Pressable,
	StyleSheet,
	ActivityIndicator,
	Alert,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

export default function LoginScreen() {
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');
	const [isLoading, setIsLoading] = useState(false);
	const { signIn } = useAuth();

	async function handleLogin() {
		console.log("handling login");
		if (!username || !password) {
			Alert.alert('Error', 'Please enter username and password');
			return;
		}
		console.log("username: "+username);
		console.log("password: "+password);
		console.log(isLoading);
		setIsLoading(true);

		const { error } = await signIn(username, password);
		console.log(isLoading);
		setIsLoading(false);

		if (error) {
			Alert.alert('Login Failed', error);
		}
		// Navigation handled automatically by _layout.tsx
	}

	return (
		<View style={styles.container}>
			<View style={styles.card}>
				<Text style={styles.title}>🏭 IoT Hub Dashboard</Text>
				<Text style={styles.subtitle}>Login to continue</Text>

				<TextInput
					style={styles.input}
					placeholder="Username"
					value={username}
					onChangeText={setUsername}
					autoCapitalize="none"
					autoCorrect={false}
				/>

				<TextInput
					style={styles.input}
					placeholder="Password"
					value={password}
					onChangeText={setPassword}
					secureTextEntry
					autoCapitalize="none"
					autoCorrect={false}
				/>

				<Pressable
					style={({ pressed }) => [
						styles.button,
						pressed && styles.buttonPressed,
					]}
					onPress={handleLogin}
					disabled={isLoading}
				>
					{isLoading ? (
						<ActivityIndicator color="#fff" />
					) : (
						<Text style={styles.buttonText}>Login</Text>
					)}
				</Pressable>

				<View style={styles.credentialsHint}>
					<Text style={styles.hintTitle}>Test Credentials:</Text>
					<Text style={styles.hintText}>Owner: owner / owner123</Text>
					<Text style={styles.hintText}>
						Technician: technician / tech123
					</Text>
				</View>
			</View>
		</View>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: '#f5f5f5',
		padding: 16,
	},
	card: {
		width: '100%',
		maxWidth: 400,
		backgroundColor: '#fff',
		borderRadius: 16,
		padding: 24,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 8,
		elevation: 4,
	},
	title: {
		fontSize: 28,
		fontWeight: 'bold',
		textAlign: 'center',
		marginBottom: 8,
		color: '#1a1a1a',
	},
	subtitle: {
		fontSize: 16,
		textAlign: 'center',
		color: '#666',
		marginBottom: 32,
	},
	input: {
		borderWidth: 1,
		borderColor: '#ddd',
		borderRadius: 8,
		padding: 12,
		marginBottom: 16,
		fontSize: 16,
		backgroundColor: '#fafafa',
	},
	button: {
		backgroundColor: '#007AFF',
		borderRadius: 8,
		padding: 16,
		alignItems: 'center',
		marginTop: 8,
	},
	buttonPressed: {
		opacity: 0.7,
	},
	buttonText: {
		color: '#fff',
		fontSize: 16,
		fontWeight: '600',
	},
	credentialsHint: {
		marginTop: 24,
		padding: 16,
		backgroundColor: '#f0f9ff',
		borderRadius: 8,
		borderLeftWidth: 3,
		borderLeftColor: '#007AFF',
	},
	hintTitle: {
		fontSize: 14,
		fontWeight: '600',
		color: '#1a1a1a',
		marginBottom: 8,
	},
	hintText: {
		fontSize: 14,
		color: '#666',
		fontFamily: 'monospace',
		marginBottom: 4,
	},
});
