import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useDispatch } from 'react-redux';
import Api from '../../api/Api';

export default function AuthLoadingScreen({ navigation }) {
    const dispatch = useDispatch();

    useEffect(() => {
        checkToken();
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
                    navigation.replace('Dashboard');
                    return;
                }
            }
        } catch (error) {
            console.log("Auth Restoration Failed:", error);
        }

        // If no token or invalid, go to Login
        navigation.replace('Login');
    };

    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color="#4f46e5" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }
});
