import api from './axios';
import API_URLS from './config';

export const registerUser = (data: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phoneNumber?: string;
  acceptedTerms: boolean;
}) => {
  return api.post(API_URLS.REGISTER, data);
};

export const loginUser = (data: { email: string; password: string }) => {
  return api.post(API_URLS.LOGIN, data);
};

export const forgotPassword = (email: string) => {
  return api.post('/auth/forgot-password', { email });
};

export const resetPassword = (data: {
  token: string;
  password: string;
  confirmPassword: string;
}) => {
  return api.post('/auth/reset-password', data);
};

export const logoutUser = (token: string) => {
  return api.post(
    API_URLS.LOGOUT,
    {},
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
};
