import axios from 'axios';

// Create an axios instance
const Api = axios.create({
    baseURL: 'http://192.168.1.37:5000/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
});

import * as SecureStore from 'expo-secure-store';

// Request interceptor to add auth token
Api.interceptors.request.use(
    async (config) => {
        try {
            const token = await SecureStore.getItemAsync('user_token');
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        } catch (error) {
            console.error("Error retrieving token:", error);
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

export default Api;
