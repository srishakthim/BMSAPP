import api from './client';

export const getMyDevices = async (params?: {
  page?: number;
  limit?: number;
}) => {
  const query: string[] = [];

  if (params?.page) {
    query.push(`page=${params.page}`);
  }

  if (params?.limit) {
    query.push(`limit=${params.limit}`);
  }

  const url = `/devices/my-devices${query.length ? `?${query.join('&')}` : ''}`;

  const response = await api.get(url);

  return response.data;
};

export const getDevices = async (params?: {
  page?: number;
  limit?: number;
}) => {
  const query: string[] = [];

  if (params?.page) {
    query.push(`page=${params.page}`);
  }

  if (params?.limit) {
    query.push(`limit=${params.limit}`);
  }

  const url = `/devices${query.length ? `?${query.join('&')}` : ''}`;

  const response = await api.get(url);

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

export const assignDevice = async (deviceId: string, userId: string) => {
  const response = await api.patch(`/devices/${deviceId}/assign`, {
    userId,
  });

  return response.data;
};
