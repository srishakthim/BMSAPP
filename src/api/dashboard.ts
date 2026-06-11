import api from './client';

/* Dashboard */

export const getDashboardSummary = (userId?: string) =>
  api.get('/dashboard/summary', {
    params: userId ? { userId } : {},
  });

export const getSocDistribution = () =>
  api.get('/dashboard/soc-distribution');

/* Analytics */

export const getSocTrend = (
  deviceId?: string,
  range: string = '24h',
) =>
  api.get('/analytics/soc-trend', {
    params: {
      deviceId,
      range,
    },
  });

export const getFleetSummary = (
  range: string = '24h',
) =>
  api.get('/analytics/fleet-summary', {
    params: {
      range,
    },
  });

/* Devices */

export const getDevices = () =>
  api.get('/devices');

export const getMyDevices = () =>
  api.get('/devices/my-devices');

/* Alerts */

export const getRecentAlerts = () =>
  api.get('/alerts/recent');

export const getAlertSummary = () =>
  api.get('/alerts/summary');