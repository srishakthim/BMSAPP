import axios from 'axios';
import API_URLS from './config';

const api = axios.create({
  baseURL: API_URLS.BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// (future JWT support)
api.interceptors.request.use(config => {
  return config;
});

export default api;
