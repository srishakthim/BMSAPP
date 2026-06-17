// src/api/alertServices.ts

import api from './client';

// Get Alerts
export const getAlerts = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  severity?: string;
  status?: string;
  deviceId?: string;
  from?: string;
  to?: string;
}) => {
  const response = await api.get('/alerts', {
    params,
  });

  return response.data;
};

// Alert Statistics
export const getAlertStats = async () => {
  const response = await api.get('/alerts/stats');

  return response.data;
};

// Recent Alerts
export const getRecentAlerts = async (limit = 10) => {
  const response = await api.get('/alerts/recent', {
    params: { limit },
  });

  return response.data;
};

// Acknowledge Alert
export const acknowledgeAlert = async (alertId: string) => {
  const response = await api.patch(
    `/alerts/${alertId}/acknowledge`,
  );

  return response.data;
};

// Resolve Alert
export const resolveAlert = async (alertId: string) => {
  const response = await api.patch(
    `/alerts/${alertId}/resolve`,
  );

  return response.data;
};

// Delete Alert
export const deleteAlert = async (alertId: string) => {
  const response = await api.delete(
    `/alerts/${alertId}`,
  );

  return response.data;
};