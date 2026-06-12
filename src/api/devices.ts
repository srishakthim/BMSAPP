import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_URLS from './config';

const getHeaders = async () => {
  const token = await AsyncStorage.getItem('token');
  console.log('TOKEN =>', token);

  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
};

export const getMyDevices = async (page = 1, limit = 12) => {
  const headers = await getHeaders();

  const res = await axios.get(
    `${API_URLS.BASE_URL}/devices/my-devices?page=${page}&limit=${limit}`,
    { headers },
  );

  return res.data;
};

export const getDeviceById = async (id: string) => {
  const headers = await getHeaders();

  const res = await axios.get(`${API_URLS.BASE_URL}/devices/${id}`, {
    headers,
  });

  return res.data;
};

export const registerDevice = async (payload: {
  deviceId: string;
  deviceName: string;
  dataSubscription: string;
  batteryType: string;
}) => {
  const headers = await getHeaders();

  return axios.post(`${API_URLS.BASE_URL}/devices/register`, payload, {
    headers,
  });
};

export const updateDevice = async (deviceId: string, payload: any) => {
  const headers = await getHeaders();

  return axios.put(`${API_URLS.BASE_URL}/devices/${deviceId}`, payload, {
    headers,
  });
};

export const deleteDevice = async (deviceId: string) => {
  const headers = await getHeaders();

  return axios.delete(`${API_URLS.BASE_URL}/devices/${deviceId}`, { headers });
};

export const getDevices = async (page = 1, limit = 30) => {
  const headers = await getHeaders();

  const res = await axios.get(
    `${API_URLS.BASE_URL}/devices?page=${page}&limit=${limit}`,
    { headers },
  );

  return res.data;
};
