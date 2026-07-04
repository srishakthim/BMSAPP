import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { Alert, Platform } from 'react-native';
import api from './client';
import API_URLS from './config';

const DOWNLOAD_PATH =
  Platform.OS === 'android'
    ? RNFS.DownloadDirectoryPath
    : RNFS.DocumentDirectoryPath;

export interface AuditLog {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  details: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
  user: {
    fullName: string;
    email: string;
    role: string;
  } | null;
}

export interface AuditStats {
  totalActivities: number;
  todayActivities: number;
  activeUsers: number;
  failedActions: number;
  criticalEvents: number;
}

export interface AuditLogsResponse {
  data: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuditFilters {
  page?: number;
  limit?: number;
  search?: string;
  entity?: string;
  action?: string;
  from?: string;
  to?: string;
}

// Generic buildQuery function
function buildQuery(filters: AuditFilters): string {
  return Object.entries(filters)
    .filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    )
    .map(
      ([key, value]) =>
        `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
    )
    .join('&');
}

// Get Audit Logs
export const getAuditLogs = async (
  filters: AuditFilters = {},
): Promise<{ success: boolean; data: AuditLogsResponse }> => {
  const query = buildQuery(filters);

  const response = await api.get(`/audit${query ? `?${query}` : ''}`);

  return response.data;
};

// Get Audit Stats
export const getAuditStats = async (): Promise<{
  success: boolean;
  data: AuditStats;
}> => {
  const response = await api.get('/audit/stats');

  return response.data;
};

// Get Filter Options
export const getAuditFilterOptions = async (): Promise<{
  success: boolean;
  data: {
    entities: string[];
    actions: string[];
  };
}> => {
  const response = await api.get('/audit/filters');

  return response.data;
};

// Download CSV
export const downloadAuditCSV = async (
  filters: Omit<AuditFilters, 'page' | 'limit'> = {},
): Promise<string> => {
  const token = await AsyncStorage.getItem('token');

  const query = buildQuery(filters);

  const response = await fetch(
    `${API_URLS.BASE_URL}/audit/export${query ? `?${query}` : ''}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error('Failed to export audit logs.');
  }

  const csv = await response.text();

  const fileName = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;

  const filePath = `${DOWNLOAD_PATH}/${fileName}`;

  await RNFS.writeFile(filePath, csv, 'utf8');

  Alert.alert('Success', `CSV downloaded successfully.\n\n${filePath}`);

  return filePath;
};
