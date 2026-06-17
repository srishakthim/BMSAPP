import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';

import Modal from 'react-native-modal';
import Icon from 'react-native-vector-icons/Feather';

import {
  getAlerts,
  getAlertStats,
  getRecentAlerts,
  acknowledgeAlert,
  resolveAlert,
  deleteAlert,
} from '../../../api/alertService';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { PieChart } from 'react-native-chart-kit';
import Share from 'react-native-share';
import RNFS from 'react-native-fs';
import XLSX from 'xlsx';
import { generatePDF } from 'react-native-html-to-pdf';
import { RefreshControl } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';

const AdminAlertsScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);

  const [stats, setStats] = useState<any>({});

  const [selectedAlert, setSelectedAlert] = useState<any>(null);

  const [search, setSearch] = useState('');

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);
  const [severityFilter, setSeverityFilter] = useState('All');

  const [statusFilter, setStatusFilter] = useState('All');

  const [fromDate, setFromDate] = useState('');

  const [toDate, setToDate] = useState('');

  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const [deviceFilter, setDeviceFilter] = useState('');

  const [chartType, setChartType] = useState<'line' | 'bar'>('line');

  const [chartRange, setChartRange] = useState<'daily' | 'weekly' | 'monthly'>(
    'daily',
  );

  const loadData = async (pageNumber = 1, showLoader = false) => {
    try {
      if (showLoader) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }

      const [alertsRes, statsRes, recentRes] = await Promise.all([
        getAlerts({
          page: pageNumber,
          limit: 20,
          search,
          severity: severityFilter === 'All' ? undefined : severityFilter,
          status: statusFilter === 'All' ? undefined : statusFilter,
          deviceId: deviceFilter || undefined,
          from: fromDate,
          to: toDate,
        }),
        getAlertStats(),
        getRecentAlerts(5),
      ]);

      setAlerts(alertsRes.data || []);
      setTotalPages(alertsRes.pagination?.totalPages || 1);

      setStats(statsRes.data || {});
      setRecentAlerts(recentRes.data || []);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData(1, true);

    const interval = setInterval(() => {
      loadData(page, false);
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleAcknowledge = async (alert: any) => {
    await acknowledgeAlert(alert.id);
    loadData(page);
  };

  const handleResolve = async (alert: any) => {
    await resolveAlert(alert.id);
    loadData(page);
  };

  const handleDelete = async (alert: any) => {
    Alert.alert('Delete Alert', 'Are you sure?', [
      {
        text: 'Cancel',
      },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteAlert(alert.id);
          loadData(page);
        },
      },
    ]);
  };

  const getStatus = (alert?: any) => {
    if (!alert) return '--';

    if (alert.isResolved) return 'Resolved';
    if (alert.isAcknowledged) return 'Acknowledged';

    return 'Active';
  };

  const formatDateTime = (value?: string) => {
    if (!value) return '--';
    return new Date(value).toLocaleString();
  };

  const formatDuration = (from?: string, to?: string) => {
    if (!from) return '--';

    const start = new Date(from).getTime();
    const end = to ? new Date(to).getTime() : Date.now();

    const minutes = Math.floor((end - start) / 60000);

    const hours = Math.floor(minutes / 60);
    const remaining = minutes % 60;

    return hours > 0 ? `${hours}h ${remaining}m` : `${remaining} min`;
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL':
        return '#FF5252';
      case 'WARNING':
        return '#FFB300';
      default:
        return '#448AFF';
    }
  };

  const getStatusColor = (alert?: any) => {
    if (!alert) return '#64748B';

    if (alert.isResolved) return '#00E676';
    if (alert.isAcknowledged) return '#FFB300';

    return '#FF5252';
  };

  const exportCSV = async () => {
    try {
      const csvData = [
        ['Alert ID', 'Device', 'Severity', 'Message'],
        ...alerts.map(a => [
          a.id,
          a.device?.deviceName || '',
          a.severity,
          a.message,
        ]),
      ];

      const csv = csvData.map(row => row.join(',')).join('\n');

      const path = `${RNFS.DownloadDirectoryPath}/alerts.csv`;

      await RNFS.writeFile(path, csv, 'utf8');

      Alert.alert('Success', `CSV saved:\n${path}`);

      await Share.open({
        url: `file://${path}`,
        type: 'text/csv',
      });
    } catch (error) {
      console.log('CSV Export Error:', error);
    }
  };

  const exportExcel = async () => {
    try {
      const worksheet = XLSX.utils.json_to_sheet(
        alerts.map(alert => ({
          AlertID: alert.id,
          Device: alert.device?.deviceName,
          Severity: alert.severity,
          Message: alert.message,
          Status: getStatus(alert),
          Time: new Date(alert.createdAt).toLocaleString(),
        })),
      );

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Alerts');

      const excelData = XLSX.write(workbook, {
        type: 'base64',
        bookType: 'xlsx',
      });

      const path = `${RNFS.DownloadDirectoryPath}/alerts.xlsx`;

      await RNFS.writeFile(path, excelData, 'base64');

      Alert.alert('Success', `Excel saved:\n${path}`);

      await Share.open({
        url: `file://${path}`,
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
    } catch (error) {
      console.log('Excel Export Error:', error);
    }
  };

  const exportPDF = async () => {
    try {
      const html = `
      <h1>Alerts Report</h1>
      <table border="1" cellspacing="0" cellpadding="5">
        <tr>
          <th>Device</th>
          <th>Severity</th>
          <th>Message</th>
        </tr>
        ${alerts
          .map(
            alert => `
            <tr>
              <td>${alert.device?.deviceName || '-'}</td>
              <td>${alert.severity}</td>
              <td>${alert.message}</td>
            </tr>
          `,
          )
          .join('')}
      </table>
    `;

      const pdf = await generatePDF({
        html,
        fileName: 'alerts-report',
        directory: 'Download',
      });

      Alert.alert('Success', `PDF saved:\n${pdf.filePath}`);

      await Share.open({
        url: `file://${pdf.filePath}`,
        type: 'application/pdf',
      });
    } catch (error) {
      console.log('PDF Export Error:', error);
    }
  };

  const StatCard = ({ title, value, color }: any) => (
    <View
      style={{
        width: '48%',
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
      }}
    >
      <Text>{title}</Text>

      <Text
        style={{
          color,
          fontSize: 24,
          fontWeight: '700',
        }}
      >
        {value}
      </Text>
    </View>
  );

  const InfoRow = ({ label, value }: any) => (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value || '--'}</Text>
    </View>
  );

  const MetricCard = ({ label, value, suffix = '' }: any) => (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>
        {value ?? '--'}
        {value !== undefined ? suffix : ''}
      </Text>
    </View>
  );

  const renderAlert = ({ item }: any) => (
    <TouchableOpacity
      style={styles.alertCard}
      onPress={() => setSelectedAlert(item)}
    >
      <View style={styles.alertHeader}>
        <Text style={styles.alertTitle}>{item.device?.deviceName || '--'}</Text>

        <Text
          style={{
            color:
              item.severity === 'CRITICAL'
                ? '#FF5252'
                : item.severity === 'WARNING'
                ? '#FFB300'
                : '#448AFF',
            fontWeight: '700',
          }}
        >
          {item.severity}
        </Text>
      </View>

      <Text style={styles.alertMessage}>{item.message}</Text>

      <Text style={styles.alertTime}>
        {new Date(item.createdAt).toLocaleString()}
      </Text>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleAcknowledge(item)}
        >
          <Icon name="check" size={16} color="#FFB300" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleResolve(item)}
        >
          <Icon name="check-circle" size={16} color="#00E676" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => handleDelete(item)}
        >
          <Icon name="trash-2" size={16} color="#FF5252" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(page)}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color="#111" />
          </TouchableOpacity>

          <Text style={styles.title}>Admin Alerts</Text>

          <View style={{ width: 24 }} />
        </View>
        {/* Stats */}
        <View style={styles.statsGrid}>
          <StatCard
            title="Total Alerts"
            value={stats.totalAlerts || 0}
            color="#448AFF"
          />

          <StatCard
            title="Active Alerts"
            value={stats.activeAlerts || 0}
            color="#FF5252"
          />

          <StatCard
            title="Critical Alerts"
            value={stats.criticalAlerts || 0}
            color="#FF5252"
          />

          <StatCard
            title="Warning Alerts"
            value={stats.warningAlerts || 0}
            color="#FFB300"
          />

          <StatCard
            title="Resolved Alerts"
            value={stats.resolvedAlerts || 0}
            color="#00E676"
          />

          <StatCard
            title="Acknowledged"
            value={stats.acknowledgedAlerts || 0}
            color="#FFB300"
          />
        </View>
        <View style={styles.filterCard}>
          {/* Search */}
          <View style={styles.searchContainer}>
            <Icon
              name="search"
              size={18}
              color="#64748B"
              style={styles.searchIcon}
            />

            <TextInput
              placeholder="Search Device, Alert ID..."
              placeholderTextColor="#64748B"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
          </View>

          {/* Severity */}
          <View style={styles.dropdown}>
            <Picker
              selectedValue={severityFilter}
              onValueChange={setSeverityFilter}
            >
              <Picker.Item label="All Severities" value="All" color="#64748B" />
              <Picker.Item label="Critical" value="CRITICAL" color="#64748B" />
              <Picker.Item label="Warning" value="WARNING" color="#64748B" />
              <Picker.Item label="Info" value="INFO" color="#64748B" />
            </Picker>
          </View>

          {/* Status */}
          <View style={styles.dropdown}>
            <Picker
              selectedValue={statusFilter}
              onValueChange={setStatusFilter}
            >
              <Picker.Item label="All Status" value="All" color="#64748B" />
              <Picker.Item label="Active" value="ACTIVE" color="#64748B" />
              <Picker.Item
                label="Acknowledged"
                value="ACKNOWLEDGED"
                color="#64748B"
              />
              <Picker.Item label="Resolved" value="RESOLVED" color="#64748B" />
            </Picker>
          </View>

          {/* Date Filters */}
          <View style={styles.dateRow}>
            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setShowFromPicker(true)}
            >
              <Text>{fromDate || 'From Date'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateBtn}
              onPress={() => setShowToPicker(true)}
            >
              <Text>{toDate || 'To Date'}</Text>
            </TouchableOpacity>
          </View>

          {showFromPicker && (
            <DateTimePicker
              value={new Date()}
              mode="date"
              onChange={(event, date) => {
                setShowFromPicker(false);

                if (date) {
                  setFromDate(date.toISOString().split('T')[0]);
                }
              }}
            />
          )}

          {showToPicker && (
            <DateTimePicker
              value={new Date()}
              mode="date"
              onChange={(event, date) => {
                setShowToPicker(false);

                if (date) {
                  setToDate(date.toISOString().split('T')[0]);
                }
              }}
            />
          )}

          {/* Apply Filters */}
          <TouchableOpacity
            style={styles.applyBtn}
            onPress={() => loadData(1, true)}
          >
            <Text style={styles.applyText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.exportRow}>
          <TouchableOpacity style={styles.exportBtn} onPress={exportCSV}>
            <Icon name="file-text" size={18} color="#FFF" />
            <Text style={styles.exportText}>CSV</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportBtn} onPress={exportExcel}>
            <Icon name="download" size={18} color="#FFF" />
            <Text style={styles.exportText}>Excel</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportBtn} onPress={exportPDF}>
            <Icon name="printer" size={18} color="#FFF" />
            <Text style={styles.exportText}>PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => loadData(page, true)}
          >
            <Icon name="refresh-cw" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
        <View style={styles.tableContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator>
            <View>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headerCell, { width: 90 }]}>Alert ID</Text>
                <Text style={[styles.headerCell, { width: 120 }]}>Device</Text>
                <Text style={[styles.headerCell, { width: 100 }]}>
                  Alert Type
                </Text>
                <Text style={[styles.headerCell, { width: 100 }]}>
                  Severity
                </Text>
                <Text style={[styles.headerCell, { width: 220 }]}>Message</Text>
                <Text style={[styles.headerCell, { width: 170 }]}>Time</Text>
                <Text style={[styles.headerCell, { width: 120 }]}>Status</Text>
                <Text style={[styles.headerCell, { width: 220 }]}>Action</Text>
              </View>

              {/* Table Rows */}
              {alerts.map(alert => (
                <View key={alert.id} style={styles.tableRow}>
                  <Text style={[styles.tableCell, { width: 90 }]}>
                    {alert.id?.slice(0, 8)}
                  </Text>

                  <Text style={[styles.tableCell, { width: 120 }]}>
                    {alert.device?.deviceName || '--'}
                  </Text>

                  <Text style={[styles.tableCell, { width: 100 }]}>
                    {alert.alertType || '--'}
                  </Text>

                  <Text
                    style={[
                      styles.tableCell,
                      {
                        width: 100,
                        color:
                          alert.severity === 'CRITICAL'
                            ? '#FF5252'
                            : alert.severity === 'WARNING'
                            ? '#FFB300'
                            : '#448AFF',
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {alert.severity}
                  </Text>

                  <Text
                    numberOfLines={2}
                    style={[styles.tableCell, { width: 220 }]}
                  >
                    {alert.message}
                  </Text>

                  <Text style={[styles.tableCell, { width: 170 }]}>
                    {new Date(alert.createdAt).toLocaleString()}
                  </Text>

                  <Text style={[styles.tableCell, { width: 120 }]}>
                    {getStatus(alert)}
                  </Text>

                  <View
                    style={[
                      styles.tableCell,
                      {
                        width: 220,
                        flexDirection: 'row',
                        alignItems: 'center',
                      },
                    ]}
                  >
                    <TouchableOpacity
                      style={styles.tableActionBtn}
                      onPress={() => setSelectedAlert(alert)}
                    >
                      <Icon name="eye" size={16} color="#2F6BFF" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.tableActionBtn}
                      onPress={() => handleAcknowledge(alert)}
                    >
                      <Icon name="check" size={16} color="#FFB300" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.tableActionBtn}
                      onPress={() => handleResolve(alert)}
                    >
                      <Icon name="check-circle" size={16} color="#00C853" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.tableActionBtn}
                      onPress={() => handleDelete(alert)}
                    >
                      <Icon name="trash-2" size={16} color="#FF5252" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
        <View style={styles.paginationContainer}>
          <TouchableOpacity
            disabled={page === 1}
            style={[styles.paginationBtn, page === 1 && { opacity: 0.5 }]}
            onPress={() => {
              const newPage = page - 1;
              setPage(newPage);
              loadData(newPage);
            }}
          >
            <Text style={styles.paginationText}>Previous</Text>
          </TouchableOpacity>

          <Text style={styles.paginationInfo}>
            Page {page} of {totalPages}
          </Text>

          <TouchableOpacity
            disabled={page === totalPages}
            style={[
              styles.paginationBtn,
              page === totalPages && { opacity: 0.5 },
            ]}
            onPress={() => {
              const newPage = page + 1;
              setPage(newPage);
              loadData(newPage);
            }}
          >
            <Text style={styles.paginationText}>Next</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={[
              styles.toggleBtn,
              chartType === 'line' && styles.activeToggle,
            ]}
            onPress={() => setChartType('line')}
          >
            <Text>Line</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.toggleBtn,
              chartType === 'bar' && styles.activeToggle,
            ]}
            onPress={() => setChartType('bar')}
          >
            <Text>Bar</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.toggleRow}>
          {['daily', 'weekly', 'monthly'].map(item => (
            <TouchableOpacity
              key={item}
              style={[
                styles.toggleBtn,
                chartRange === item && styles.activeToggle,
              ]}
              onPress={() => setChartRange(item as any)}
            >
              <Text>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Alert Trend</Text>

          {chartType === 'line' ? (
            <LineChart
              data={{
                labels:
                  stats?.trend?.map((i: any) =>
                    new Date(i.date).toLocaleDateString(),
                  ) || [],
                datasets: [
                  {
                    data: stats?.trend?.map((i: any) => i.alerts) || [],
                  },
                ],
              }}
              width={340}
              height={220}
              chartConfig={{
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                color: () => '#00E676',
              }}
            />
          ) : (
            <BarChart
              data={{
                labels:
                  stats?.trend?.map((i: any) =>
                    new Date(i.date).toLocaleDateString(),
                  ) || [],
                datasets: [
                  {
                    data: stats?.trend?.map((i: any) => i.alerts) || [],
                  },
                ],
              }}
              width={340}
              height={220}
              yAxisLabel=""
              yAxisSuffix=""
              chartConfig={{
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                color: () => '#00E676',
              }}
            />
          )}
        </View>
        <View style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Severity Distribution</Text>

          <PieChart
            data={stats?.severityDistribution || []}
            width={350}
            height={220}
            accessor="value"
            backgroundColor="transparent"
            paddingLeft="0"
            chartConfig={{
              color: () => '#fff',
            }}
          />
        </View>
        <View style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Device-wise Alerts</Text>

          {stats?.deviceAlerts?.map((device: any) => (
            <View key={device.deviceId} style={styles.deviceCard}>
              <Text>{device.deviceName}</Text>

              <Text>{device.count}</Text>
            </View>
          ))}
        </View>
        <View style={styles.chartCard}>
          <Text style={styles.sectionTitle}>Real-Time Alert Feed</Text>

          {recentAlerts.map(alert => (
            <View key={alert.id} style={styles.feedCard}>
              <Text>{alert.device?.deviceName}</Text>

              <Text>{alert.message}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Details Modal */}
      <Modal
        isVisible={!!selectedAlert}
        style={{ margin: 0 }}
        animationIn="slideInRight"
        animationOut="slideOutRight"
      >
        {selectedAlert && (
          <View style={styles.drawerContainer}>
            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Header */}
              <View style={styles.drawerHeader}>
                <View>
                  <Text style={styles.drawerSubTitle}>Alert Details</Text>

                  <Text style={styles.drawerTitle}>
                    ALT-
                    {String(selectedAlert?.id || '')
                      .slice(0, 6)
                      .toUpperCase()}
                  </Text>
                </View>

                <TouchableOpacity onPress={() => setSelectedAlert(null)}>
                  <Icon name="x" size={24} color="#FF5252" />
                </TouchableOpacity>
              </View>

              {/* Badges */}
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor:
                        getSeverityColor(selectedAlert?.severity) + '20',
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: getSeverityColor(selectedAlert?.severity),
                      fontWeight: '700',
                    }}
                  >
                    {selectedAlert?.severity}
                  </Text>
                </View>

                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: getStatusColor(selectedAlert) + '20',
                    },
                  ]}
                >
                  {selectedAlert && (
                    <Text
                      style={{
                        color: getStatusColor(selectedAlert),
                        fontWeight: '700',
                      }}
                    >
                      {getStatus(selectedAlert)}
                    </Text>
                  )}
                </View>
              </View>

              {/* Device Info */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Device Information</Text>

                <InfoRow
                  label="Device Name"
                  value={selectedAlert?.device?.deviceName}
                />

                <InfoRow
                  label="Serial Number"
                  value={selectedAlert?.device?.serialNumber}
                />

                <InfoRow
                  label="Battery Type"
                  value={selectedAlert?.device?.registration?.batteryType}
                />

                <InfoRow
                  label="Assigned User"
                  value={selectedAlert?.device?.user?.fullName || 'Unassigned'}
                />
              </View>

              {/* Alert Info */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Alert Information</Text>

                <InfoRow label="Alert Type" value={selectedAlert?.alertType} />

                <InfoRow
                  label="Triggered Time"
                  value={formatDateTime(selectedAlert?.createdAt)}
                />

                <InfoRow
                  label="Duration"
                  value={formatDuration(
                    selectedAlert?.createdAt,
                    selectedAlert?.resolvedAt,
                  )}
                />

                <InfoRow label="Message" value={selectedAlert?.message} />
              </View>

              {/* Sensor Snapshot */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Sensor Snapshot</Text>

                <View style={styles.metricGrid}>
                  <MetricCard
                    label="SOC"
                    value={selectedAlert?.sensorSnapshot?.soc}
                    suffix="%"
                  />

                  <MetricCard
                    label="Voltage"
                    value={selectedAlert?.sensorSnapshot?.voltage}
                    suffix="V"
                  />

                  <MetricCard
                    label="Current"
                    value={selectedAlert?.sensorSnapshot?.current}
                    suffix="A"
                  />

                  <MetricCard
                    label="Temp"
                    value={selectedAlert?.sensorSnapshot?.temperature}
                    suffix="°C"
                  />
                </View>

                <Text style={styles.snapshotTime}>
                  Snapshot:{' '}
                  {formatDateTime(selectedAlert?.sensorSnapshot?.recordedAt)}
                </Text>
              </View>

              {/* Timeline */}
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading}>Alert Timeline</Text>

                <View style={styles.timelineItem}>
                  <View style={styles.timelineDot} />
                  <View>
                    <Text style={styles.timelineTitle}>Alert Triggered</Text>
                    <Text style={styles.timelineTime}>
                      {formatDateTime(selectedAlert?.createdAt)}
                    </Text>
                  </View>
                </View>

                {selectedAlert?.acknowledgedAt && (
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineDot} />
                    <View>
                      <Text style={styles.timelineTitle}>
                        User Acknowledged
                      </Text>
                      <Text style={styles.timelineTime}>
                        {formatDateTime(selectedAlert?.acknowledgedAt)}
                      </Text>
                    </View>
                  </View>
                )}

                {selectedAlert?.resolvedAt && (
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineDot} />
                    <View>
                      <Text style={styles.timelineTitle}>Alert Resolved</Text>
                      <Text style={styles.timelineTime}>
                        {formatDateTime(selectedAlert?.resolvedAt)}
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
};

export default AdminAlertsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7FB',
    padding: 16,
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 10,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111',
  },

  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  statsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    marginHorizontal: 4,
    padding: 14,
    borderRadius: 12,
    elevation: 2,
  },

  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 8,
  },

  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  filterInput: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    width: '48%',
    elevation: 1,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },

  alertCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },

  alertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  alertTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },

  alertMessage: {
    color: '#666',
    marginTop: 8,
    lineHeight: 20,
  },

  alertTime: {
    color: '#999',
    marginTop: 8,
    fontSize: 12,
  },

  actions: {
    flexDirection: 'row',
    marginTop: 12,
  },

  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 15,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
    color: '#111',
  },

  deviceCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },

  feedCard: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },

  tableContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginTop: 10,
    elevation: 2,
  },

  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#2F6BFF',
    paddingVertical: 12,
  },

  headerCell: {
    color: '#fff',
    fontWeight: '700',
    paddingHorizontal: 10,
  },

  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    minHeight: 60,
    alignItems: 'center',
  },

  tableCell: {
    paddingHorizontal: 10,
    color: '#111',
  },

  tableActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },

  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 30,
  },

  paginationBtn: {
    backgroundColor: '#2F6BFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },

  paginationText: {
    color: '#fff',
    fontWeight: '700',
  },

  paginationInfo: {
    fontSize: 16,
    fontWeight: '600',
  },

  modal: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    color: '#111',
  },

  closeBtn: {
    marginTop: 20,
    backgroundColor: '#2F6BFF',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  filterCard: {
    backgroundColor: '#FFF',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 52,
    marginBottom: 12,
  },

  searchIcon: {
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
  },

  dropdown: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    marginBottom: 10,
  },

  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  dateBtn: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 10,
    marginHorizontal: 4,
  },

  applyBtn: {
    backgroundColor: '#2F6BFF',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    alignItems: 'center',
  },

  applyText: {
    color: '#FFF',
    fontWeight: '700',
  },

  exportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2F6BFF',
    padding: 10,
    borderRadius: 10,
    flex: 1,
    marginRight: 8,
    justifyContent: 'center',
  },

  exportText: {
    color: '#FFF',
    marginLeft: 6,
  },

  refreshBtn: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#00C853',
    justifyContent: 'center',
    alignItems: 'center',
  },

  toggleRow: {
    flexDirection: 'row',
    marginBottom: 15,
  },

  toggleBtn: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 8,
    marginRight: 10,
  },

  activeToggle: {
    backgroundColor: '#2F6BFF',
  },

  drawerContainer: {
    flex: 1,
    backgroundColor: '#F6F7FB',
    padding: 20,
  },

  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },

  drawerSubTitle: {
    color: '#64748B',
    fontSize: 12,
    textTransform: 'uppercase',
  },

  drawerTitle: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 5,
  },

  badgeRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },

  badge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
  },

  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 16,
    marginBottom: 15,
  },

  sectionHeading: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 15,
  },

  infoLabel: {
    color: '#64748B',
    fontSize: 12,
  },

  infoValue: {
    color: '#111827',
    fontSize: 15,
    marginTop: 4,
  },

  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  metricCard: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },

  metricLabel: {
    color: '#64748B',
    fontSize: 12,
  },

  metricValue: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 5,
  },

  snapshotTime: {
    color: '#64748B',
    marginTop: 10,
    fontSize: 12,
  },

  timelineItem: {
    flexDirection: 'row',
    marginBottom: 15,
  },

  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00E676',
    marginTop: 5,
    marginRight: 10,
  },

  timelineTitle: {
    color: '#111827',
    fontWeight: '600',
  },

  timelineTime: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 3,
  },
});
