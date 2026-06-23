import api from './client';
import RNFS from 'react-native-fs';

export interface ReportFilters {
  from?: string;
  to?: string;
  deviceId?: string;
  severity?: string;
  status?: string;
}

export interface UserReportFilters {
  deviceId: string;
  from?: string;
  to?: string;
  severity?: string;
  limit?: number;
}

function buildParams(filters: any) {
  return Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  );
}

// ==========================
// Admin Reports
// ==========================

export const getFleetReport = async (filters: any = {}) => {
  const response = await api.get('/reports/fleet', {
    params: buildParams(filters),
  });

  return response.data;
};

export const getDeviceReport = async (filters: any = {}) => {
  const response = await api.get('/reports/devices', {
    params: buildParams(filters),
  });

  return response.data;
};

export const getAlertReport = async (filters: any = {}) => {
  const response = await api.get('/reports/alerts', {
    params: buildParams(filters),
  });

  return response.data;
};

export const getBatteryHealthReport = async (filters: any = {}) => {
  const response = await api.get('/reports/battery-health', {
    params: buildParams(filters),
  });

  return response.data;
};

export const getAuditReport = async (filters: any = {}) => {
  const response = await api.get('/reports/audit', {
    params: buildParams(filters),
  });

  return response.data;
};

// ==========================
// User Reports (Missing APIs)
// ==========================

export const getUserPerformanceReport = async (filters: UserReportFilters) => {
  const response = await api.get('/reports/user-performance', {
    params: buildParams(filters),
  });

  return response.data;
};

export const getUserTelemetryReport = async (filters: UserReportFilters) => {
  const response = await api.get('/reports/user-telemetry', {
    params: buildParams(filters),
  });

  return response.data;
};

export const getUserAlertReport = async (filters: UserReportFilters) => {
  const response = await api.get('/reports/user-alerts', {
    params: buildParams(filters),
  });

  return response.data;
};

// ==========================
// CSV Export
// ==========================

export const downloadCSV = async (tab: string, filters: any = {}) => {
  const params = buildParams({
    type: tab,
    ...filters,
  });

  const response = await api.get('/reports/export', {
    params,
    responseType: 'text',
  });

  return response.data;
};

// ==========================
// User CSV Export
// ==========================

export const downloadUserCSV = async (
  type: 'performance' | 'telemetry' | 'alerts',
  filters: UserReportFilters,
) => {
  const response = await api.get('/reports/user-export', {
    params: {
      type,
      ...buildParams(filters),
    },
    responseType: 'text',
  });

  const csvData = response.data;

  const fileName = `${type}-report-${Date.now()}.csv`;

  const filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;

  await RNFS.writeFile(filePath, csvData, 'utf8');

  return filePath;
};
