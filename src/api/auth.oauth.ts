import { Linking } from 'react-native';
import API_URLS from './config';

const BASE_URL = API_URLS.BASE_URL;

export const loginWithGoogle = async () => {
  const url = `${BASE_URL}/auth/google`;
  await Linking.openURL(url);
};

export const loginWithMicrosoft = async () => {
  const url = `${BASE_URL}/auth/microsoft`;
  await Linking.openURL(url);
};
