import api from './client';

export const getUserAnalytics = async (
  deviceId: string,
  range: string = '24h',
) => {
  const response = await api.get(
    `/analytics/user-analytics?deviceId=${encodeURIComponent(
      deviceId,
    )}&range=${range}`,
  );

  return response.data;
};

export const getSocTrend = async (range = '24h', deviceId?: string) => {
  const response = await api.get(
    `/analytics/soc-trend?range=${range}${
      deviceId ? `&deviceId=${deviceId}` : ''
    }`,
  );

  return response.data;
};

export const getTemperatureTrend = async (range = '24h', deviceId?: string) => {
  const response = await api.get(
    `/analytics/temperature-trend?range=${range}${
      deviceId ? `&deviceId=${deviceId}` : ''
    }`,
  );

  return response.data;
};

export const getVoltageTrend = async (range = '24h', deviceId?: string) => {
  const response = await api.get(
    `/analytics/voltage-trend?range=${range}${
      deviceId ? `&deviceId=${deviceId}` : ''
    }`,
  );

  return response.data;
};

export const getCurrentTrend = async (range = '24h', deviceId?: string) => {
  const response = await api.get(
    `/analytics/current-trend?range=${range}${
      deviceId ? `&deviceId=${deviceId}` : ''
    }`,
  );

  return response.data;
};

export const getAlertAnalytics = async (range = '30d') => {
  const response = await api.get(`/analytics/alert-analytics?range=${range}`);

  return response.data;
};

export const getFleetSummary = async (range = '24h') => {
  const response = await api.get(`/analytics/fleet-summary?range=${range}`);

  return response.data;
};

export const getHealthPopupData = async () => {
  const response = await api.get('/analytics/health-popup');

  return response.data;
};

export const getDashboardSummary = async (userId?: string) => {
  const response = await api.get(
    `/dashboard/summary${
      userId ? `?userId=${encodeURIComponent(userId)}` : ''
    }`,
  );

  return response.data;
};

export const getDeviceComparison = async () => {
  const response = await api.get('/analytics/device-comparison');

  return response.data;
};
