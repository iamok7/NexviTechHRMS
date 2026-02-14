import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Dimensions,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Animated,
    Easing
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Feather } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useDispatch } from 'react-redux';
import * as SecureStore from 'expo-secure-store'; // Import SecureStore
import LottieView from 'lottie-react-native';
import Api from '../../api/Api';

const { width, height } = Dimensions.get('window');

// Blob/Liquid Background Component
const LiquidBackground = () => {
    return (
        <View style={StyleSheet.absoluteFill}>
            {/* Top Left Blob - Indigo */}
            <View style={[
                styles.blob,
                {
                    backgroundColor: 'rgba(199, 210, 254, 0.4)', // indigo-200, 0.4
                    top: -height * 0.1,
                    left: -width * 0.2,
                    width: width * 1.2,
                    height: width * 1.2
                }
            ]} />

            {/* Bottom Right Blob - Purple */}
            <View style={[
                styles.blob,
                {
                    backgroundColor: 'rgba(233, 213, 255, 0.4)', // purple-200, 0.4
                    bottom: -height * 0.1,
                    right: -width * 0.2,
                    width: width,
                    height: width
                }
            ]} />
        </View>
    );
};

export default function LoginPage({ navigation }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [fadeAnim] = useState(new Animated.Value(0));
    const [slideAnim] = useState(new Animated.Value(30));

    const dispatch = useDispatch();

    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                easing: Easing.out(Easing.back(1.2)),
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Missing Fields', 'Please enter both email and password.');
            return;
        }

        setIsLoading(true);

        try {
            // Call the actual Backend API
            const response = await Api.post('/auth/login', {
                email: email,
                password: password
            });

            console.log("Login Login Response:", response.data);

            if (response.data && (response.data.token || response.data.access)) {
                // Dispatch to Redux Store
                const token = response.data.token || response.data.access;

                // SAVE TOKEN SECURELY
                await SecureStore.setItemAsync('user_token', token);

                dispatch({
                    type: 'SET_USER',
                    payload: { ...response.data.user, token }
                });

                // Navigate based on Role
                const roles = response.data.user.roles || [];
                if (roles.includes('manager') || roles.includes('admin') || roles.includes('hr')) {
                    navigation.replace('ManagerDashboard');
                } else {
                    navigation.replace('Dashboard');
                }
            } else {
                Alert.alert('Login Failed', 'Invalid response from server.');
            }

        } catch (error) {
            console.error("Login Error:", error);
            // Handle specific error messages if available
            const errorMessage = error.response?.data?.message || 'Invalid credentials or server error.';
            Alert.alert('Login Failed', errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="dark" />
            <LiquidBackground />

            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1, justifyContent: 'center' }}
            >
                <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 20 }}>

                    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
                        {/* Glass Card */}
                        <BlurView intensity={40} tint="light" style={styles.glassCard}>

                            {/* Logo Area */}
                            <View style={styles.logoContainer}>
                                <View style={styles.logoBox}>
                                    <LottieView
                                        source={require('../../../assets/N_Motion.json')}
                                        autoPlay
                                        loop
                                        style={{ width: 140, height: 140 }}
                                    />
                                </View>
                                <Text style={styles.logoText}>NexviTech Intelligence</Text>
                            </View>

                            <Text style={styles.title}>Welcome Back</Text>
                            <Text style={styles.subtitle}>Sign in to access your HR workspace</Text>

                            {/* Form */}
                            <View style={styles.formContainer}>

                                {/* Email Input */}
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Email Address</Text>
                                    <View style={styles.inputWrapper}>
                                        <Feather name="mail" size={18} color="#94a3b8" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="name@company.com"
                                            placeholderTextColor="#cbd5e1"
                                            value={email}
                                            onChangeText={setEmail}
                                            autoCapitalize="none"
                                            keyboardType="email-address"
                                        />
                                    </View>
                                </View>

                                {/* Password Input */}
                                <View style={styles.inputGroup}>
                                    <Text style={styles.label}>Password</Text>
                                    <View style={styles.inputWrapper}>
                                        <Feather name="lock" size={18} color="#94a3b8" style={styles.inputIcon} />
                                        <TextInput
                                            style={styles.input}
                                            placeholder="••••••••"
                                            placeholderTextColor="#cbd5e1"
                                            value={password}
                                            onChangeText={setPassword}
                                            secureTextEntry
                                        />
                                    </View>
                                </View>

                                {/* Footer Actions */}
                                <View style={styles.footerActions}>
                                    <TouchableOpacity style={styles.checkboxContainer}>
                                        <View style={[styles.checkbox, { borderColor: '#cbd5e1' }]} />
                                        <Text style={styles.rememberText}>Remember me</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity>
                                        <Text style={styles.forgotText}>Forgot Password?</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Login Button */}
                                <TouchableOpacity onPress={handleLogin} disabled={isLoading} activeOpacity={0.8}>
                                    <LinearGradient
                                        colors={['#4f46e5', '#7c3aed']} // Indigo-600 to Purple-600
                                        start={{ x: 0, y: 0 }}
                                        end={{ x: 1, y: 0 }}
                                        style={styles.button}
                                    >
                                        {isLoading ? (
                                            <Text style={styles.buttonText}>Signing In...</Text>
                                        ) : (
                                            <Text style={styles.buttonText}>Sign In</Text>
                                        )}
                                    </LinearGradient>
                                </TouchableOpacity>

                            </View>

                            <Text style={styles.copyright}>
                                © {new Date().getFullYear()} NexviTech. All rights reserved.
                            </Text>

                        </BlurView>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC', // Slate-50
    },
    blob: {
        position: 'absolute',
        borderRadius: 9999, // circle
    },
    glassCard: {
        borderRadius: 40,
        overflow: 'hidden',
        padding: 32,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.6)',
        backgroundColor: 'rgba(255, 255, 255, 0.7)',
        // Shadow for iOS
        shadowColor: '#4338ca', // Indigo-700ish
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        // Elevation for Android
        elevation: 10,
    },
    logoContainer: {
        alignItems: 'center',
        marginBottom: 24,
    },
    logoBox: {
        width: 150,
        height: 150,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: {
        fontSize: 18,
        fontWeight: '800',
        color: '#312e81',
        marginTop: -10,
        letterSpacing: 1.2,
        textTransform: 'uppercase',
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        textAlign: 'center',
        color: '#1e293b', // Slate-800
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 14,
        fontWeight: '500',
        textAlign: 'center',
        color: '#64748b', // Slate-500
        marginBottom: 32,
    },
    formContainer: {
        width: '100%',
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 12,
        fontWeight: '700',
        color: '#94a3b8', // Slate-400
        marginBottom: 8,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginLeft: 4,
    },
    inputWrapper: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderWidth: 1,
        borderColor: '#e2e8f0', // Slate-200
        borderRadius: 16,
        paddingHorizontal: 16,
        height: 56,
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        fontWeight: '600',
        color: '#1e293b',
    },
    footerActions: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
        marginTop: 4,
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    checkbox: {
        width: 18,
        height: 18,
        borderWidth: 2,
        borderRadius: 4,
        marginRight: 8,
    },
    rememberText: {
        fontSize: 14,
        color: '#64748b',
        fontWeight: '500',
    },
    forgotText: {
        fontSize: 14,
        color: '#4f46e5',
        fontWeight: 'bold',
    },
    button: {
        paddingVertical: 16,
        borderRadius: 16,
        alignItems: 'center',
        shadowColor: '#4f46e5',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    buttonText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    copyright: {
        textAlign: 'center',
        color: '#94a3b8',
        fontSize: 12,
        marginTop: 32,
        fontWeight: '500',
    },
});
