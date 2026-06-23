import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TextInput,
} from 'react-native';
import RNFS from 'react-native-fs';
import { PermissionsAndroid, Platform } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Alert } from 'react-native';
import {
  getFleetReport,
  getDeviceReport,
  getAlertReport,
  getBatteryHealthReport,
  getAuditReport,
  downloadCSV,
} from '../../../api/reportService';

import { getDevices } from '../../../api/devices';

const COLORS = {
  bg: '#F7F8FC',
  card: '#FFFFFF',
  green: '#00E676',
  red: '#FF5252',
  yellow: '#FFB300',
  blue: '#448AFF',
  text: '#111827',
  sub: '#6B7280',
};

const normalizeResponse = (res: any) =>
  res?.data?.data ?? res?.data ?? res ?? null;

type ReportTab = 'fleet' | 'devices' | 'alerts' | 'health' | 'audit';

export default function ReportsScreen() {
  const [tab, setTab] = useState<ReportTab>('fleet');

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [deviceId, setDeviceId] = useState('');

  const [devices, setDevices] = useState<any[]>([]);

  const [fleetData, setFleetData] = useState<any>(null);
  const [deviceData, setDeviceData] = useState<any[]>([]);
  const [alertData, setAlertData] = useState<any[]>([]);
  const [healthData, setHealthData] = useState<any[]>([]);
  const [auditData, setAuditData] = useState<any[]>([]);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');

  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadDevices();
  }, []);

  const handleExport = async () => {
    try {
      setExporting(true);

      const csvData = await downloadCSV(tab, {
        from: fromDate || undefined,
        to: toDate || undefined,
        deviceId: deviceId || undefined,
        severity: severity || undefined,
        status: status || undefined,
      });

      const fileName = `${tab}_report_${Date.now()}.csv`;

      const path =
        Platform.OS === 'android'
          ? `${RNFS.DownloadDirectoryPath}/${fileName}`
          : `${RNFS.DocumentDirectoryPath}/${fileName}`;

      // Android 13+
      if (Platform.OS === 'android' && Platform.Version < 33) {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission',
            message: 'App needs storage permission to save reports',
            buttonPositive: 'Allow',
          },
        );

        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          throw new Error('Storage permission denied');
        }
      }

      await RNFS.writeFile(path, csvData, 'utf8');

      Alert.alert('CSV exported successfully', `File saved to\n${path}`);
    } catch (error) {
      console.log('EXPORT ERROR =>', error);
      Alert.alert('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  const generateReport = useCallback(async () => {
    try {
      setLoading(true);

      const filters = {
        from: fromDate || undefined,
        to: toDate || undefined,
        deviceId: deviceId || undefined,
        severity: severity || undefined,
        status: status || undefined,
      };

      switch (tab) {
        case 'fleet': {
          const res = await getFleetReport({
            from: filters.from,
            to: filters.to,
            deviceId: filters.deviceId,
          });
          setFleetData(normalizeResponse(res));
          break;
        }

        case 'devices': {
          const res = await getDeviceReport({
            from: filters.from,
            to: filters.to,
            deviceId: filters.deviceId,
            status: filters.status,
          });

          const d = normalizeResponse(res);
          setDeviceData(Array.isArray(d) ? d : d?.devices || []);
          break;
        }

        case 'alerts': {
          const res = await getAlertReport({
            from: filters.from,
            to: filters.to,
            deviceId: filters.deviceId,
            severity: filters.severity,
          });

          const a = normalizeResponse(res);
          setAlertData(Array.isArray(a) ? a : a?.alerts || []);
          break;
        }

        case 'health': {
          const res = await getBatteryHealthReport({
            from: filters.from,
            to: filters.to,
            deviceId: filters.deviceId,
            status: filters.status,
          });
          const h = normalizeResponse(res);
          setHealthData(Array.isArray(h) ? h : h?.devices || h?.health || []);
          break;
        }

        case 'audit': {
          const res = await getAuditReport({
            from: filters.from,
            to: filters.to,
            deviceId: filters.deviceId,
          });

          const au = normalizeResponse(res);
          setAuditData(Array.isArray(au) ? au : au?.audits || []);
          break;
        }
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, [tab, deviceId, severity, status, fromDate, toDate]);

  useEffect(() => {
    generateReport();
  }, [generateReport]);

  const loadDevices = async () => {
    try {
      const res = await getDevices();
      const d = normalizeResponse(res);
      setDevices(Array.isArray(d) ? d : d?.devices || []);
    } catch (err) {
      console.log(err);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await generateReport();
    setRefreshing(false);
  }, [generateReport]);

  const getSOCColor = (soc: number) => {
    if (soc >= 60) return COLORS.green;
    if (soc >= 30) return COLORS.yellow;
    return COLORS.red;
  };

  const getTempColor = (temp: number) => {
    if (temp > 45) return COLORS.red;
    if (temp > 35) return COLORS.yellow;
    return COLORS.text;
  };

  const getHealthColor = (score: number) => {
    if (score >= 80) return COLORS.green;
    if (score >= 60) return COLORS.yellow;
    return COLORS.red;
  };

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleString();
  };

  const healthLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  const healthColor = (score: number) => {
    if (score >= 80) return COLORS.green;
    if (score >= 60) return COLORS.yellow;
    return COLORS.red;
  };

  const getRoleColor = (role: string) => {
    return role === 'ADMIN' ? '#AB47BC' : COLORS.blue;
  };

  const getRoleBg = (role: string) => {
    return role === 'ADMIN' ? 'rgba(171,71,188,0.15)' : 'rgba(68,138,255,0.12)';
  };

  const renderFleet = () => {
    if (!fleetData) {
      return (
        <View style={styles.card}>
          <Text style={styles.sub}>Generate report to view fleet summary</Text>
        </View>
      );
    }

    const metrics = [
      {
        label: 'Total Devices',
        value: fleetData.totalDevices,
        color: COLORS.text,
      },
      {
        label: 'Online Devices',
        value: fleetData.onlineDevices,
        color: COLORS.green,
      },
      {
        label: 'Offline Devices',
        value: fleetData.offlineDevices,
        color: COLORS.red,
      },
      {
        label: 'Warning Devices',
        value: fleetData.warningDevices,
        color: COLORS.yellow,
      },
      {
        label: 'Total Active Alerts',
        value: fleetData.totalActiveAlerts,
        color: COLORS.red,
      },
      {
        label: 'Critical Alerts',
        value: fleetData.criticalAlerts,
        color: COLORS.red,
      },
      {
        label: 'Warning Alerts',
        value: fleetData.warningAlerts,
        color: COLORS.yellow,
      },
      {
        label: 'Total Capacity',
        value: `${fleetData.totalCapacityMWh} MWh`,
        color: COLORS.blue,
      },
      {
        label: 'Average SOC',
        value: `${fleetData.avgSOC}%`,
        color: COLORS.green,
      },
      {
        label: 'Average Temperature',
        value: `${fleetData.avgTemperature}°C`,
        color: COLORS.yellow,
      },
      {
        label: 'Average Voltage',
        value: `${fleetData.avgVoltage}V`,
        color: COLORS.blue,
      },
      {
        label: 'Fleet Health Score',
        value: `${fleetData.fleetHealthScore}%`,
        color:
          fleetData.fleetHealthScore >= 80
            ? COLORS.green
            : fleetData.fleetHealthScore >= 60
            ? COLORS.yellow
            : COLORS.red,
      },
    ];

    return (
      <>
        {/* Fleet Overview */}
        <View style={styles.card}>
          <Text style={styles.title}>Fleet Overview</Text>

          {metrics.slice(0, 6).map(metric => (
            <Metric
              key={metric.label}
              label={metric.label}
              value={metric.value}
              color={metric.color}
            />
          ))}
        </View>

        {/* Performance Metrics */}
        <View style={styles.card}>
          <Text style={styles.title}>Performance Metrics</Text>

          {metrics.slice(6).map(metric => (
            <Metric
              key={metric.label}
              label={metric.label}
              value={metric.value}
              color={metric.color}
            />
          ))}
        </View>

        {/* Device Status Breakdown */}
        <View style={styles.card}>
          <Text style={styles.title}>Device Status Breakdown</Text>

          <View style={styles.breakdownContainer}>
            {[
              {
                label: 'Online',
                value: fleetData.onlineDevices,
                color: COLORS.green,
              },
              {
                label: 'Offline',
                value: fleetData.offlineDevices,
                color: COLORS.red,
              },
              {
                label: 'Warning',
                value: fleetData.warningDevices,
                color: COLORS.yellow,
              },
              {
                label: 'Total',
                value: fleetData.totalDevices,
                color: COLORS.text,
              },
            ].map(item => {
              const pct =
                item.label === 'Total'
                  ? 100
                  : Math.round(
                      (item.value / Math.max(fleetData.totalDevices || 1, 1)) *
                        100,
                    );

              return (
                <View key={item.label} style={styles.breakdownCard}>
                  <Text style={styles.breakdownLabel}>{item.label}</Text>

                  <Text style={[styles.breakdownValue, { color: item.color }]}>
                    {item.value}
                  </Text>

                  <Text style={styles.breakdownPercent}>{pct}% of fleet</Text>
                </View>
              );
            })}
          </View>
        </View>
      </>
    );
  };

  const renderDevices = () => {
    if (!deviceData.length) {
      return (
        <View style={styles.card}>
          <Text style={styles.sub}>No devices found for selected filters</Text>
        </View>
      );
    }

    return (
      <View style={styles.card}>
        <Text style={styles.title}>Device Report ({deviceData.length})</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            {/* Header */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.headerCell]}>Device</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Type</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Status</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>SOC</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Voltage</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Temp</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Capacity
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Battery</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Assigned To
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Alerts</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Health</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Last Seen
              </Text>
            </View>

            {/* Rows */}
            {deviceData.map(device => (
              <View key={device.id} style={styles.tableRow}>
                <Text
                  style={[
                    styles.tableCell,
                    { color: COLORS.text, fontWeight: '700' },
                  ]}
                >
                  {device.name || device.deviceName}
                </Text>

                <Text style={styles.tableCell}>{device.type || '-'}</Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color:
                        device.status === 'ONLINE'
                          ? COLORS.green
                          : device.status === 'OFFLINE'
                          ? COLORS.red
                          : COLORS.yellow,
                    },
                  ]}
                >
                  {device.status}
                </Text>

                <Text
                  style={[styles.tableCell, { color: getSOCColor(device.soc) }]}
                >
                  {Number(device.soc || 0).toFixed(1)}%
                </Text>

                <Text style={styles.tableCell}>
                  {Number(device.voltage || 0).toFixed(1)}V
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    { color: getTempColor(device.temperature) },
                  ]}
                >
                  {Number(device.temperature || 0).toFixed(1)}°C
                </Text>

                <Text style={styles.tableCell}>{device.capacity || 0} kWh</Text>

                <Text style={styles.tableCell}>
                  {device.batteryType?.replace(/_/g, ' ') || '-'}
                </Text>

                <Text style={styles.tableCell}>{device.assignedTo || '-'}</Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color:
                        device.activeAlerts > 0 ? COLORS.red : COLORS.green,
                    },
                  ]}
                >
                  {device.activeAlerts || 0}
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    { color: getHealthColor(device.healthScore) },
                  ]}
                >
                  {device.healthScore || 0}%
                </Text>

                <Text style={styles.tableCell}>
                  {formatDate(device.lastSeen)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  const getAlertStatus = (alert: any) => {
    if (alert.isResolved) return { text: 'Resolved', color: COLORS.green };

    if (alert.isAcknowledged)
      return { text: 'Acknowledged', color: COLORS.yellow };

    return { text: 'Active', color: COLORS.red };
  };

  const renderAlerts = () => {
    if (!alertData.length) {
      return (
        <View style={styles.card}>
          <Text style={styles.sub}>No alerts found for selected filters</Text>
        </View>
      );
    }

    return (
      <View style={styles.card}>
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            {/* Header */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.headerCell]}>
                Date & Time
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Device</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Alert Type
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Severity
              </Text>

              <Text
                style={[styles.tableCell, styles.headerCell, { width: 250 }]}
              >
                Message
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Status</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Resolved By
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Acknowledged By
              </Text>
            </View>

            {/* Rows */}
            {alertData.map(alert => {
              const status = getAlertStatus(alert);

              return (
                <View key={alert.id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                    {formatDate(alert.createdAt)}
                  </Text>

                  <Text
                    style={[
                      styles.tableCell,
                      {
                        color: COLORS.text,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {alert.device?.deviceName || '-'}
                  </Text>

                  <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                    {alert.alertType?.replace(/_/g, ' ') || '-'}
                  </Text>

                  <Text
                    style={[
                      styles.tableCell,
                      {
                        color:
                          alert.severity === 'CRITICAL'
                            ? COLORS.red
                            : alert.severity === 'WARNING'
                            ? COLORS.yellow
                            : COLORS.blue,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {alert.severity}
                  </Text>

                  <Text
                    style={[
                      styles.tableCell,
                      {
                        width: 250,
                        color: COLORS.sub,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {alert.message || '-'}
                  </Text>

                  <Text
                    style={[
                      styles.tableCell,
                      {
                        color: status.color,
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {status.text}
                  </Text>

                  <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                    {alert.resolvedBy?.fullName || '-'}
                  </Text>

                  <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                    {alert.acknowledgedBy?.fullName || '-'}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderHealth = () => {
    if (!healthData.length) {
      return (
        <View style={styles.card}>
          <Text style={styles.sub}>No device data available</Text>
        </View>
      );
    }

    return (
      <View style={styles.card}>
        <Text style={styles.title}>
          Battery Health Report ({healthData.length})
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            {/* Header */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.headerCell]}>Device</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Status</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>SOC</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Voltage</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Temp</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Alerts</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Health</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                Condition
              </Text>
            </View>

            {/* Rows */}
            {healthData.map(device => (
              <View key={device.id} style={styles.tableRow}>
                <Text
                  style={[
                    styles.tableCell,
                    {
                      color: COLORS.text,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {device.name || device.deviceName}
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color:
                        device.status === 'ONLINE'
                          ? COLORS.green
                          : device.status === 'OFFLINE'
                          ? COLORS.red
                          : COLORS.yellow,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {device.status}
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    { color: getSOCColor(device.soc || 0) },
                  ]}
                >
                  {Number(device.soc || 0).toFixed(1)}%
                </Text>

                <Text style={styles.tableCell}>
                  {Number(device.voltage || 0).toFixed(1)}V
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color: getTempColor(device.temperature || 0),
                    },
                  ]}
                >
                  {Number(device.temperature || 0).toFixed(1)}°C
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color:
                        (device.totalAlerts || 0) > 0
                          ? COLORS.red
                          : COLORS.green,
                    },
                  ]}
                >
                  {device.totalAlerts || 0}
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color: getHealthColor(device.healthScore || 0),
                      fontWeight: '700',
                    },
                  ]}
                >
                  {device.healthScore || 0}%
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color: healthColor(device.healthScore || 0),
                      fontWeight: '700',
                    },
                  ]}
                >
                  {healthLabel(device.healthScore || 0)}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };

  const renderAudit = () => {
    if (!auditData.length) {
      return (
        <View style={styles.card}>
          <Text style={styles.sub}>
            No audit logs found for selected filters
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.card}>
        <Text style={styles.title}>
          User Activity Report ({auditData.length})
        </Text>

        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View>
            {/* Header */}
            <View style={[styles.tableRow, styles.tableHeader]}>
              <Text style={[styles.tableCell, styles.headerCell]}>
                Date & Time
              </Text>

              <Text style={[styles.tableCell, styles.headerCell]}>User</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Email</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Role</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Action</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>Entity</Text>

              <Text style={[styles.tableCell, styles.headerCell]}>
                IP Address
              </Text>
            </View>

            {/* Rows */}
            {auditData.map(log => (
              <View key={log.id} style={styles.tableRow}>
                <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                  {formatDate(log.createdAt)}
                </Text>

                <Text
                  style={[
                    styles.tableCell,
                    {
                      color: COLORS.text,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {log.user?.fullName || '—'}
                </Text>

                <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                  {log.user?.email || '—'}
                </Text>

                <View
                  style={[
                    styles.tableCell,
                    {
                      justifyContent: 'center',
                    },
                  ]}
                >
                  <View
                    style={{
                      alignSelf: 'flex-start',
                      backgroundColor: getRoleBg(log.user?.role),
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 20,
                    }}
                  >
                    <Text
                      style={{
                        color: getRoleColor(log.user?.role),
                        fontSize: 11,
                        fontWeight: '700',
                      }}
                    >
                      {log.user?.role || '—'}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                  {log.action?.replace(/_/g, ' ') || '—'}
                </Text>

                <Text style={[styles.tableCell, { color: COLORS.sub }]}>
                  {log.entity || '—'}
                </Text>

                <Text style={[styles.tableCell, { color: '#607D8B' }]}>
                  {log.ipAddress || '—'}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    );
  };
  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Text style={styles.header}>Reports</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {['fleet', 'devices', 'alerts', 'health', 'audit'].map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.activeTab]}
            onPress={() => setTab(t as ReportTab)}
          >
            <Text style={styles.tabText}>{t.toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.filterCard}>
        <Text style={styles.filterTitle}>Filters</Text>

        {/* From Date */}
        <Text style={styles.sub}>From Date</Text>
        <TextInput
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#666"
          value={fromDate}
          onChangeText={setFromDate}
          style={styles.input}
        />

        {/* To Date */}
        <Text style={styles.sub}>To Date</Text>
        <TextInput
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#666"
          value={toDate}
          onChangeText={setToDate}
          style={styles.input}
        />

        {/* Device Filter */}
        <Text style={styles.sub}>Device</Text>

        <Picker
          selectedValue={deviceId}
          onValueChange={setDeviceId}
          dropdownIconColor="#111827"
          style={{ color: COLORS.text, backgroundColor: '#F9FAFB' }}
        >
          <Picker.Item label="All Devices" value="" />

          {devices.map((d: any) => (
            <Picker.Item key={d.id} label={d.deviceName} value={d.id} />
          ))}
        </Picker>

        {/* Status Filter */}
        {(tab === 'devices' || tab === 'health') && (
          <>
            <Text style={styles.sub}>Status</Text>

            <Picker
              selectedValue={status}
              onValueChange={setStatus}
              dropdownIconColor="#111827"
              style={{ color: COLORS.text, backgroundColor: '#F9FAFB' }}
            >
              <Picker.Item label="All Status" value="" />
              <Picker.Item label="ONLINE" value="ONLINE" />
              <Picker.Item label="OFFLINE" value="OFFLINE" />
              <Picker.Item label="WARNING" value="WARNING" />
            </Picker>
          </>
        )}

        {/* Severity Filter */}
        {tab === 'alerts' && (
          <>
            <Text style={styles.sub}>Severity</Text>

            <Picker
              selectedValue={severity}
              onValueChange={setSeverity}
              dropdownIconColor="#111827"
              style={{ color: COLORS.text, backgroundColor: '#F9FAFB' }}
            >
              <Picker.Item label="All Severity" value="" />
              <Picker.Item label="CRITICAL" value="CRITICAL" />
              <Picker.Item label="WARNING" value="WARNING" />
              <Picker.Item label="INFO" value="INFO" />
            </Picker>
          </>
        )}

        <TouchableOpacity
          style={styles.button}
          onPress={generateReport}
          disabled={loading}
        >
          <Text
            style={{
              color: '#000',
              fontWeight: '700',
            }}
          >
            {loading ? 'Generating...' : 'Generate Report'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExport}
          disabled={exporting}
        >
          <Text
            style={{
              color: '#fff',
              fontWeight: '700',
            }}
          >
            {exporting ? 'Exporting...' : 'Export CSV'}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={COLORS.green} />
      ) : (
        <>
          {tab === 'fleet' && renderFleet()}
          {tab === 'devices' && renderDevices()}
          {tab === 'alerts' && renderAlerts()}
          {tab === 'health' && renderHealth()}
          {tab === 'audit' && renderAudit()}
        </>
      )}
      {/* Export Footer */}
      <View style={styles.exportFooter}>
        <View>
          <Text style={styles.exportTitle}>Export Report</Text>

          <Text style={styles.exportSubtitle}>
            Download the current report view as CSV
          </Text>
        </View>

        <TouchableOpacity
          style={styles.exportButton}
          onPress={handleExport}
          disabled={exporting}
        >
          <Text
            style={{
              color: '#fff',
              fontWeight: '700',
            }}
          >
            {exporting
              ? 'Exporting...'
              : `Export ${
                  tab === 'fleet'
                    ? 'Fleet Summary'
                    : tab === 'devices'
                    ? 'Device Report'
                    : tab === 'alerts'
                    ? 'Alert Report'
                    : tab === 'health'
                    ? 'Battery Health'
                    : 'User Activity'
                } CSV`}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function Metric({ label, value, color = COLORS.text }: any) {
  return (
    <View style={styles.metric}>
      <Text style={styles.sub}>{label}</Text>

      <Text style={[styles.text, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 15,
  },

  header: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 15,
  },

  tab: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#E5E7F0',
    borderRadius: 10,
    marginRight: 10,
  },

  activeTab: {
    backgroundColor: COLORS.blue,
  },

  tabText: {
    color: COLORS.text,
    fontWeight: '600',
  },

  filterCard: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 15,
    marginVertical: 15,
  },

  filterTitle: {
    color: COLORS.text,
    marginBottom: 10,
    fontWeight: '600',
  },

  button: {
    backgroundColor: COLORS.green,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
  },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },

  title: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },

  text: {
    color: COLORS.text,
    fontSize: 14,
  },

  sub: {
    color: COLORS.sub,
    fontSize: 13,
  },

  metric: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 5,
  },

  badge: {
    fontWeight: '700',
    marginBottom: 10,
  },

  input: {
    backgroundColor: '#FFFFFF',
    color: COLORS.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  exportButton: {
    backgroundColor: COLORS.blue,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },
  breakdownContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 10,
  },

  breakdownCard: {
    width: '48%',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },

  breakdownLabel: {
    color: COLORS.sub,
    fontSize: 12,
    marginBottom: 5,
  },

  breakdownValue: {
    fontSize: 24,
    fontWeight: '700',
  },

  breakdownPercent: {
    color: COLORS.sub,
    fontSize: 12,
    marginTop: 5,
  },

  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },

  tableHeader: {
    backgroundColor: '#F3F4F6',
  },

  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },

  tableCell: {
    width: 120,
    paddingVertical: 12,
    paddingHorizontal: 10,
    color: COLORS.text,
    fontSize: 12,
  },

  headerCell: {
    fontWeight: '700',
    color: COLORS.green,
    fontSize: 13,
  },
  exportFooter: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 15,
    marginTop: 15,
    marginBottom: 20,
  },

  exportTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '700',
  },

  exportSubtitle: {
    color: COLORS.sub,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 15,
  },
});
