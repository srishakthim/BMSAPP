import api from './client';

export const getUsers = async () => {
  const response = await api.get('/users');
  return response.data;
};

export const getUserById = async (id: string) => {
  const response = await api.get(`/users/${id}`);
  return response.data;
};

export const createUser = async (data: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  role: 'ADMIN' | 'USER';
}) => {
  const response = await api.post('/users', data);
  return response.data;
};

export const updateUser = async (
  id: string,
  data: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    role?: 'ADMIN' | 'USER';
    status?: 'Active' | 'Inactive';
  },
) => {
  const response = await api.put(`/users/${id}`, data);
  return response.data;
};

export const deleteUser = async (id: string) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};
