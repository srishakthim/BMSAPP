// src/api/client.ts

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_URLS from './config';

const api = axios.create({
  baseURL: API_URLS.BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  async config => {
    try {
      const token = await AsyncStorage.getItem('token');

      console.log('TOKEN =>', token);

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    } catch (error) {
      console.log('Token Error:', error);
      return config;
    }
  },
  error => Promise.reject(error),
);

export default api;
