import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useDispatch } from 'react-redux';
import LottieView from 'lottie-react-native';
import Api from '../../api/Api';

export default function AuthLoadingScreen({ navigation }) {
    const dispatch = useDispatch();

    useEffect(() => {
        // Run checkToken and a minimum delay in parallel
        const minDelay = new Promise(resolve => setTimeout(resolve, 6000));
        const tokenCheck = checkToken();

        Promise.all([tokenCheck, minDelay]).then(([redirectFn]) => {
            if (redirectFn) redirectFn();
        });
    }, []);

    const checkToken = async () => {
        try {
            const token = await SecureStore.getItemAsync('user_token');
            if (token) {
                // Verify token and get user data
                const res = await Api.get('/auth/me');
                if (res.data && res.data.success) {
                    dispatch({
                        type: 'SET_USER',
                        payload: { ...res.data.data, token }
                    });

                    const roles = res.data.data.roles || [];
                    if (roles.includes('manager') || roles.includes('admin') || roles.includes('hr')) {
                        return () => navigation.replace('ManagerDashboard');
                    } else {
                        return () => navigation.replace('Dashboard');
                    }
                }
            }
        } catch (error) {
            console.log("Auth Restoration Failed:", error);
        }

        // If no token or invalid, go to Login
        return () => navigation.replace('Login');
    };

    return (
        <View style={styles.container}>
            <View style={styles.logoContainer}>
                <LottieView
                    source={require('../../../assets/N_Motion.json')}
                    autoPlay
                    loop
                    style={{ width: 200, height: 200 }}
                />
            </View>
            <Text style={styles.logoText}>NexviTech Intelligence</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#F8FAFC'
    },
    logoContainer: {
        marginBottom: 0, // Removed bottom margin to pull text closer
        justifyContent: 'center',
        alignItems: 'center',
    },
    logoText: {
        fontSize: 22, // Larger
        fontWeight: '800', // Bolder
        color: '#312e81', // Darker Indigo (Indigo-900) for premium feel
        marginTop: -10, // Negative margin to pull it up (Lottie has internal padding)
        letterSpacing: 1.5, // Wider tracking
        textTransform: 'uppercase', // Premium look
    }
});
