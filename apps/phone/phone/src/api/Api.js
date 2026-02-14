import axios from 'axios';

// Create an axios instance
const Api = axios.create({
    baseURL: 'https://hrms.nexvitech.in/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 10000, // 10 seconds timeout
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
