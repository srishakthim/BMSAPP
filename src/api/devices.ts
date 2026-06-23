import api from './client';

export const getMyDevices = async (page = 1, limit = 20) => {
  const response = await api.get(
    `/devices/my-devices?page=${page}&limit=${limit}`,
  );

  return response.data;
};

export const getDevices = async (page = 1, limit = 20) => {
  const response = await api.get(`/devices?page=${page}&limit=${limit}`);

  return response.data;
};

export const getDeviceById = async (id: string) => {
  const response = await api.get(`/devices/${id}`);

  return response.data;
};

export const registerDevice = async (payload: any) => {
  const response = await api.post('/devices/register', payload);

  return response.data;
};

export const updateDevice = async (deviceId: string, payload: any) => {
  const response = await api.put(`/devices/${deviceId}`, payload);

  return response.data;
};

export const deleteDevice = async (deviceId: string) => {
  const response = await api.delete(`/devices/${deviceId}`);

  return response.data;
};

export const getDeviceMap = async () => {
  const response = await api.get('/devices/map');

  return response.data;
};
