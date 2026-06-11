import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_URLS from './config';

export const registerDevice = async (data: {
  deviceId: string;
  deviceName: string;
  dataSubscription: string;
  batteryType: string;
}) => {
  const token = await AsyncStorage.getItem('token');

  return axios.post(
    `${API_URLS.BASE_URL}/devices/register`,
    data,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    },
  );
};