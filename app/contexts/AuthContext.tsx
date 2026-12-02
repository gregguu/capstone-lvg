import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import users from '../config/users.json';

/**
 * User data structure (excluding sensitive information)
 */
export interface User {
	username: string;
	role: 'owner' | 'technician';
	displayName: string;
}

/**
 * Authentication context shape
 *
 * Provides user session management throughout the app.
 *
 * 🎓 LEARNING NOTE: React Context
 * Context solves "prop drilling" - passing props through many
 * components. Instead of:
 *
 * App -> Nav -> Header -> UserMenu (passing user 3 levels)
 *
 * We use Context:
 * App -> <AuthProvider> -> any component can useAuth()
 */
interface AuthContextType {
	/** Current authenticated user, null if not logged in */
	user: User | null;

	/** True while checking for existing session on app start */
	isLoading: boolean;

	/** Convenience boolean - true if user is logged in */
	isLoggedIn: boolean;

	/**
	 * Sign in with username and password
	 * @returns { error?: string } if login fails
	 */
	signIn: (username: string, password: string) => Promise<{ error?: string }>;

	/**
	 * Sign out and clear session
	 */
	signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = '@iot_hub_user';

/**
 * Authentication Provider Component
 *
 * Wraps the app to provide authentication state and methods.
 * Persists session to AsyncStorage so users stay logged in
 * between app launches.
 *
 * @example
 * ```tsx
 * <AuthProvider>
 *   <App />
 * </AuthProvider>
 * ```
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	// Check for existing session on mount
	useEffect(() => {
		loadStoredUser();
	}, []);

	/**
	 * Load user session from AsyncStorage
	 * Called on app startup to restore authentication state
	 */
	async function loadStoredUser() {
		try {
			const storedUser = await AsyncStorage.getItem(STORAGE_KEY);
			if (storedUser) {
				setUser(JSON.parse(storedUser));
			}
		} catch (error) {
			console.error('Error loading stored user:', error);
		} finally {
			setIsLoading(false);
		}
	}

	/**
	 * Authenticate user with credentials
	 *
	 * @param username - User's username
	 * @param password - User's password
	 * @returns Empty object on success, { error: string } on failure
	 *
	 * @example
	 * ```ts
	 * const { error } = await signIn('owner', 'owner123');
	 * if (error) {
	 *   alert(error);
	 * } else {
	 *   // Success - user is now signed in
	 * }
	 * ```
	 */
	const signIn = async (username: string, password: string) => {
		// Find user in hardcoded list
		const foundUser = users.find(
			(u) => u.username === username && u.password === password
		);

		if (!foundUser) {
			return { error: 'Invalid username or password' };
		}

		// Create user object without password
		const authenticatedUser: User = {
			username: foundUser.username,
			role: foundUser.role,
			displayName: foundUser.displayName,
		};

		// Store in state and AsyncStorage
		setUser(authenticatedUser);
		await AsyncStorage.setItem(
			STORAGE_KEY,
			JSON.stringify(authenticatedUser)
		);

		return {};
	};

	/**
	 * Sign out current user
	 *
	 * Clears session from both memory and AsyncStorage.
	 * Navigation to login screen is handled by _layout.tsx.
	 */
	const signOut = async () => {
		setUser(null);
		await AsyncStorage.removeItem(STORAGE_KEY);
	};

	return (
		<AuthContext.Provider
			value={{
				user,
				isLoading,
				isLoggedIn: !!user,
				signIn,
				signOut,
			}}
		>
			{children}
		</AuthContext.Provider>
	);
}

/**
 * Hook to access authentication context
 *
 * Must be used within an AuthProvider component.
 *
 * @throws Error if used outside AuthProvider
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { user, isLoggedIn, signOut } = useAuth();
 *
 *   if (!isLoggedIn) {
 *     return <Text>Please log in</Text>;
 *   }
 *
 *   return (
 *     <View>
 *       <Text>Welcome, {user.displayName}!</Text>
 *       <Button onPress={signOut}>Logout</Button>
 *     </View>
 *   );
 * }
 * ```
 */
export function useAuth() {
	const context = useContext(AuthContext);

	if (context === undefined) {
		throw new Error('useAuth must be used within an AuthProvider');
	}

	return context;
}
