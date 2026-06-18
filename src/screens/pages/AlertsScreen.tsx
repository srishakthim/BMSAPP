import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  ScrollView,
} from 'react-native';
import { RefreshControl } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Feather';
import {
  getAlerts,
  getAlertStats,
  getRecentAlerts,
} from '../../api/alertService';

const LIMIT = 20;

const recommendations: Record<string, string[]> = {
  HIGH_TEMPERATURE: [
    'Stop charging immediately',
    'Inspect cooling system',
    'Contact administrator if temperature exceeds 70°C',
  ],

  LOW_BATTERY: [
    'Recharge battery soon',
    'Avoid deep discharge',
    'Plan next trip after adequate charge',
  ],

  OVERVOLTAGE: [
    'Disconnect charger',
    'Check charging parameters',
    'Report repeated events',
  ],

  UNDERVOLTAGE: [
    'Reduce battery load',
    'Recharge before operation',
    'Inspect voltage limits',
  ],

  CELL_IMBALANCE: [
    'Avoid high-load usage',
    'Request battery balancing',
    'Monitor SOC and temperature',
  ],

  CONNECTION_LOST: [
    'Check network signal',
    'Check device power',
    'Contact support if telemetry does not resume',
  ],
};
const StatCard = ({
  title,
  value,
  subtext,
  subtextColor,
  icon,
  iconBg,
}: {
  title: string;
  value: number;
  subtext: string;
  subtextColor: string;
  icon: React.ReactNode;
  iconBg: string;
}) => (
  <View style={styles.statCard}>
    <View style={styles.statHeader}>
      <Text style={styles.statTitle}>{title}</Text>

      <View style={[styles.iconContainer, { backgroundColor: iconBg }]}>
        {icon}
      </View>
    </View>

    <Text style={styles.statValue}>{value}</Text>

    <Text style={[styles.statSubtext, { color: subtextColor }]}>{subtext}</Text>
  </View>
);

const AlertsScreen = ({ navigation }: any) => {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [recentAlerts, setRecentAlerts] = useState<any[]>([]);
  const [historyAlerts, setHistoryAlerts] = useState<any[]>([]);
  const [stats, setStats] = useState({
    activeAlerts: 0,
    criticalAlerts: 0,
    resolvedAlerts: 0,
  });
  const [loading, setLoading] = useState(false);

  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [refreshing, setRefreshing] = useState(false);

  const [preferences, setPreferences] = useState({
    inApp: true,
    email: true,
    sms: false,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [selectedAlert, setSelectedAlert] = useState<any>(null);

  const loadAlerts = async (pageNo = 1) => {
    try {
      setLoading(true);

      const res = await getAlerts({
        page: pageNo,
        limit: LIMIT,
        severity: severityFilter === 'All' ? undefined : severityFilter,
        status: statusFilter === 'All' ? undefined : statusFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
      });

      setAlerts(res?.data || []);
      setTotalPages(res?.pagination?.totalPages || 1);
      setPage(pageNo);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await getAlertStats();
      setStats(res?.data || {});
    } catch (err) {
      console.log(err);
    }
  };

  const loadRecentAlerts = async () => {
    try {
      const res = await getRecentAlerts(5);
      setRecentAlerts(res?.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  const loadHistory = async () => {
    try {
      const from = new Date();
      from.setDate(from.getDate() - 30);

      const res = await getAlerts({
        page: 1,
        limit: 100,
        from: from.toISOString().slice(0, 10),
      });

      setHistoryAlerts(res?.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  const formatDate = (date: Date) => {
    return date.toISOString().split('T')[0];
  };

  useEffect(() => {
    loadAlerts(1);
    loadStats();
    loadRecentAlerts();
    loadHistory();

    const timer = setInterval(() => {
      loadRecentAlerts();
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadAlerts(1);
  }, [severityFilter, statusFilter, fromDate, toDate]);

  const onRefresh = async () => {
    setRefreshing(true);

    await Promise.all([
      loadAlerts(page),
      loadStats(),
      loadRecentAlerts(),
      loadHistory(),
    ]);

    setRefreshing(false);
  };

  const criticalHistory = historyAlerts.filter(
    item => item.severity === 'CRITICAL',
  ).length;

  const warningHistory = historyAlerts.filter(
    item => item.severity === 'WARNING',
  ).length;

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

  const getStatusColor = (resolved: boolean) => {
    return resolved ? '#00E676' : '#FF5252';
  };

  const renderAlert = ({ item }: any) => (
    <TouchableOpacity
      style={styles.alertCard}
      onPress={() => setSelectedAlert(item)}
    >
      <View style={{ flex: 1 }}>
        <Text style={styles.alertId}>{formatAlertId(item.id)}</Text>

        <Text style={styles.device}>{item.device?.deviceName || '--'}</Text>

        <Text style={styles.type}>{formatType(item.alertType)}</Text>

        <Text style={styles.time}>{formatDateTime(item.createdAt)}</Text>
      </View>

      <View style={{ alignItems: 'flex-end' }}>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: getSeverityColor(item.severity),
            },
          ]}
        >
          <Text style={styles.badgeText}>{item.severity}</Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: getStatusColor(item.isResolved),
            },
          ]}
        >
          <Text style={styles.badgeText}>
            {item.isResolved ? 'Resolved' : 'Active'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={24} color="#111" />
          </TouchableOpacity>

          <Text style={styles.title}>My Alerts</Text>

          <View style={{ width: 24 }} />
        </View>
        <View style={styles.statsRow}>
          <StatCard
            title="Active Alerts"
            value={stats.activeAlerts || 0}
            subtext="Need attention"
            subtextColor="#FFB300"
            icon={<Icon name="bell" size={14} color="#FFB300" />}
            iconBg="rgba(255,179,0,0.12)"
          />

          <StatCard
            title="Critical Alerts"
            value={stats.criticalAlerts || 0}
            subtext="High priority"
            subtextColor="#FF5252"
            icon={<Icon name="alert-triangle" size={14} color="#FF5252" />}
            iconBg="rgba(255,82,82,0.12)"
          />

          <StatCard
            title="Resolved Alerts"
            value={stats.resolvedAlerts || 0}
            subtext="Closed alerts"
            subtextColor="#00E676"
            icon={<Icon name="check-circle" size={14} color="#00E676" />}
            iconBg="rgba(0,230,118,0.12)"
          />
        </View>
        <View style={styles.section}>
          <View style={styles.tableHeader}>
            <View>
              <Text style={styles.sectionTitle}>My Alerts Table</Text>
              <Text style={styles.sectionSubtitle}>
                View alert status and details for assigned devices
              </Text>
            </View>
          </View>

          {/* Filters */}
          <View style={styles.filtersGrid}>
            <View style={styles.filterBox}>
              <Picker
                selectedValue={severityFilter}
                onValueChange={setSeverityFilter}
              >
                <Picker.Item label="All Severity" value="All" color="#6d6c6c" />
                <Picker.Item
                  label="Critical"
                  value="CRITICAL"
                  color="#6d6c6c"
                />
                <Picker.Item label="Warning" value="WARNING" color="#6d6c6c" />
                <Picker.Item label="Info" value="INFO" color="#6d6c6c" />
              </Picker>
            </View>

            <View style={styles.filterBox}>
              <Picker
                selectedValue={statusFilter}
                onValueChange={setStatusFilter}
              >
                <Picker.Item label="All Status" value="All" color="#6d6c6c" />
                <Picker.Item label="Active" value="ACTIVE" color="#6d6c6c" />
                <Picker.Item
                  label="Resolved"
                  value="RESOLVED"
                  color="#6d6c6c"
                />
              </Picker>
            </View>

            {/* Replace with DatePicker component if needed */}
            <TouchableOpacity
              style={styles.dateBox}
              onPress={() => setShowFromPicker(true)}
            >
              <Text style={styles.dateLabel}>From Date</Text>
              <Text style={styles.dateValue}>{fromDate || 'Select Date'}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.dateBox}
              onPress={() => setShowToPicker(true)}
            >
              <Text style={styles.dateLabel}>To Date</Text>
              <Text style={styles.dateValue}>{toDate || 'Select Date'}</Text>
            </TouchableOpacity>

            {showFromPicker && (
              <DateTimePicker
                value={fromDate ? new Date(fromDate) : new Date()}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowFromPicker(false);

                  if (selectedDate) {
                    setFromDate(formatDate(selectedDate));
                  }
                }}
              />
            )}

            {showToPicker && (
              <DateTimePicker
                value={toDate ? new Date(toDate) : new Date()}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowToPicker(false);

                  if (selectedDate) {
                    setToDate(formatDate(selectedDate));
                  }
                }}
              />
            )}
          </View>

          {/* Table */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table Header */}
              <View style={styles.tableRowHeader}>
                <Text style={[styles.headerCell, { width: 110 }]}>
                  Alert ID
                </Text>
                <Text style={[styles.headerCell, { width: 120 }]}>Device</Text>
                <Text style={[styles.headerCell, { width: 140 }]}>
                  Alert Type
                </Text>
                <Text style={[styles.headerCell, { width: 100 }]}>
                  Severity
                </Text>
                <Text style={[styles.headerCell, { width: 160 }]}>Time</Text>
                <Text style={[styles.headerCell, { width: 100 }]}>Status</Text>
                <Text style={[styles.headerCell, { width: 80 }]}>Action</Text>
              </View>

              {loading ? (
                <ActivityIndicator style={{ marginVertical: 20 }} />
              ) : (
                alerts.map(alert => (
                  <View key={alert.id} style={styles.tableRow}>
                    <Text style={[styles.tableCell, { width: 110 }]}>
                      {formatAlertId(alert.id)}
                    </Text>

                    <View style={{ width: 120 }}>
                      <Text style={styles.deviceName}>
                        {alert.device?.deviceName || '--'}
                      </Text>
                      <Text style={styles.serialNumber}>
                        {alert.device?.serialNumber || '--'}
                      </Text>
                    </View>

                    <Text style={[styles.tableCell, { width: 140 }]}>
                      {formatType(alert.alertType)}
                    </Text>

                    <View style={{ width: 100 }}>
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor: getSeverityColor(alert.severity),
                          },
                        ]}
                      >
                        <Text style={styles.badgeText}>{alert.severity}</Text>
                      </View>
                    </View>

                    <Text style={[styles.tableCell, { width: 160 }]}>
                      {formatDateTime(alert.createdAt)}
                    </Text>

                    <View style={{ width: 100 }}>
                      <View
                        style={[
                          styles.badge,
                          {
                            backgroundColor: getStatusColor(alert.isResolved),
                          },
                        ]}
                      >
                        <Text style={styles.badgeText}>
                          {alert.isResolved ? 'Resolved' : 'Active'}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      style={styles.viewBtn}
                      onPress={() => setSelectedAlert(alert)}
                    >
                      <Icon name="eye" size={16} color="#007AFF" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </View>
          </ScrollView>

          {/* Pagination */}
          <View style={styles.pagination}>
            <TouchableOpacity
              disabled={page === 1}
              style={[styles.pageButton, page === 1 && styles.disabledButton]}
              onPress={() => loadAlerts(page - 1)}
            >
              <Text style={styles.pageButtonText}>Prev</Text>
            </TouchableOpacity>

            <Text style={styles.pageText}>
              Page {page} of {totalPages}
            </Text>

            <TouchableOpacity
              disabled={page === totalPages}
              style={[
                styles.pageButton,
                page === totalPages && styles.disabledButton,
              ]}
              onPress={() => loadAlerts(page + 1)}
            >
              <Text style={styles.pageButtonText}>Next</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.panelHeader}>
            <Text style={styles.sectionTitle}>Recent Alerts Feed</Text>
            <Text style={styles.sectionSubtitle}>Auto-refresh 5s</Text>
          </View>

          {recentAlerts.length === 0 ? (
            <Text style={styles.emptyText}>No recent alerts</Text>
          ) : (
            recentAlerts.map(alert => (
              <View key={alert.id} style={styles.recentFeedCard}>
                <Text style={styles.recentTime}>
                  {new Date(alert.createdAt).toLocaleTimeString()}
                </Text>

                <Text style={styles.recentTitle}>
                  {formatType(alert.alertType)}
                </Text>

                <Text style={styles.recentDevice}>
                  {alert.device?.deviceName || '--'}
                </Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification Preferences</Text>

          <TouchableOpacity
            style={styles.preferenceCard}
            onPress={() =>
              setPreferences(prev => ({
                ...prev,
                inApp: !prev.inApp,
              }))
            }
          >
            <View style={styles.preferenceLeft}>
              <View style={styles.preferenceIcon}>
                <Icon name="monitor" size={15} color="#007AFF" />
              </View>

              <Text style={styles.preferenceLabel}>In-App Notifications</Text>
            </View>

            <View
              style={[
                styles.toggleBadge,
                {
                  backgroundColor: preferences.inApp ? '#00E676' : '#64748B',
                },
              ]}
            >
              <Text style={styles.toggleText}>
                {preferences.inApp ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.preferenceCard}
            onPress={() =>
              setPreferences(prev => ({
                ...prev,
                email: !prev.email,
              }))
            }
          >
            <View style={styles.preferenceLeft}>
              <View style={styles.preferenceIcon}>
                <Icon name="mail" size={15} color="#007AFF" />
              </View>

              <Text style={styles.preferenceLabel}>Email Notifications</Text>
            </View>

            <View
              style={[
                styles.toggleBadge,
                {
                  backgroundColor: preferences.email ? '#00E676' : '#64748B',
                },
              ]}
            >
              <Text style={styles.toggleText}>
                {preferences.email ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.preferenceCard}
            onPress={() =>
              setPreferences(prev => ({
                ...prev,
                sms: !prev.sms,
              }))
            }
          >
            <View style={styles.preferenceLeft}>
              <View style={styles.preferenceIcon}>
                <Icon name="message-square" size={15} color="#007AFF" />
              </View>

              <Text style={styles.preferenceLabel}>SMS Notifications</Text>
            </View>

            <View
              style={[
                styles.toggleBadge,
                { backgroundColor: preferences.sms ? '#00E676' : '#64748B' },
              ]}
            >
              <Text style={styles.toggleText}>
                {preferences.sms ? 'ON' : 'OFF'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>Alert History</Text>
            <Text style={styles.sectionSubtitle}>Last 30 Days</Text>
          </View>

          <View style={styles.historyRow}>
            <View style={styles.historyCard}>
              <Text style={styles.historyLabel}>Critical Alerts</Text>

              <Text style={[styles.historyValue, { color: '#FF5252' }]}>
                {criticalHistory}
              </Text>
            </View>

            <View style={styles.historyCard}>
              <Text style={styles.historyLabel}>Warning Alerts</Text>

              <Text style={[styles.historyValue, { color: '#FFB300' }]}>
                {warningHistory}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alert Recommendations</Text>

          {Object.entries(recommendations)
            .slice(0, 3)
            .map(([type, items]) => (
              <View key={type} style={styles.recommendationCard}>
                <Text style={styles.recommendationTitle}>
                  {formatType(type)}
                </Text>

                <Text style={styles.recommendationSubtitle}>
                  Recommendation
                </Text>

                {items.map(item => (
                  <Text key={item} style={styles.recommendationItem}>
                    • {item}
                  </Text>
                ))}
              </View>
            ))}
        </View>
      </ScrollView>

      <Modal visible={!!selectedAlert} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <ScrollView
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
              paddingVertical: 20,
            }}
          >
            <View style={styles.modalContainer}>
              {selectedAlert && (
                <>
                  {/* Header */}
                  <View style={styles.modalHeader}>
                    <View>
                      <Text style={styles.modalLabel}>ALERT DETAILS</Text>

                      <Text style={styles.modalTitle}>
                        {formatAlertId(selectedAlert.id)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.closeIconBtn}
                      onPress={() => setSelectedAlert(null)}
                    >
                      <Icon name="x" size={18} color="#64748B" />
                    </TouchableOpacity>
                  </View>

                  {/* Device + Alert Info */}
                  <View style={styles.infoGrid}>
                    <View style={styles.infoCard}>
                      <Text style={styles.cardTitle}>Device Info</Text>

                      <Text style={styles.infoItem}>
                        Device Name: {selectedAlert.device?.deviceName || '--'}
                      </Text>

                      <Text style={styles.infoItem}>
                        Serial Number:{' '}
                        {selectedAlert.device?.serialNumber || '--'}
                      </Text>

                      <Text style={styles.infoItem}>
                        Battery Type:{' '}
                        {selectedAlert.device?.registration?.batteryType ||
                          '--'}
                      </Text>
                    </View>

                    <View style={styles.infoCard}>
                      <Text style={styles.cardTitle}>Alert Info</Text>

                      <Text style={styles.infoItem}>
                        Alert Type: {formatType(selectedAlert.alertType)}
                      </Text>

                      <Text style={styles.infoItem}>
                        Severity: {selectedAlert.severity}
                      </Text>

                      <Text style={styles.infoItem}>
                        Status:{' '}
                        {selectedAlert.isResolved ? 'Resolved' : 'Active'}
                      </Text>

                      <Text style={styles.infoItem}>
                        Generated Time:{' '}
                        {formatDateTime(selectedAlert.createdAt)}
                      </Text>
                    </View>
                  </View>

                  {/* Battery Snapshot */}
                  <View style={styles.snapshotSection}>
                    <Text style={styles.cardTitle}>Battery Snapshot</Text>

                    <View style={styles.metricsGrid}>
                      <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>SOC</Text>

                        <Text style={styles.metricValue}>
                          {selectedAlert.sensorSnapshot?.soc ?? '--'}
                          {selectedAlert.sensorSnapshot ? '%' : ''}
                        </Text>
                      </View>

                      <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Voltage</Text>

                        <Text style={styles.metricValue}>
                          {selectedAlert.sensorSnapshot?.voltage ?? '--'}
                          {selectedAlert.sensorSnapshot ? 'V' : ''}
                        </Text>
                      </View>

                      <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Current</Text>

                        <Text style={styles.metricValue}>
                          {selectedAlert.sensorSnapshot?.current ?? '--'}
                          {selectedAlert.sensorSnapshot ? 'A' : ''}
                        </Text>
                      </View>

                      <View style={styles.metricCard}>
                        <Text style={styles.metricLabel}>Temperature</Text>

                        <Text style={styles.metricValue}>
                          {selectedAlert.sensorSnapshot?.temperature ?? '--'}
                          {selectedAlert.sensorSnapshot ? '°C' : ''}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Recommendations */}
                  <View style={styles.snapshotSection}>
                    <Text style={styles.cardTitle}>Recommendations</Text>

                    {(
                      recommendations[selectedAlert.alertType] || [
                        'Review the alert details.',
                        'Monitor battery condition.',
                        'Contact administrator if issue continues.',
                      ]
                    ).map(item => (
                      <Text key={item} style={styles.recommendationItem}>
                        • {item}
                      </Text>
                    ))}
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const formatAlertId = (id: string) =>
  `ALT-${String(id).slice(0, 6).toUpperCase()}`;

const formatType = (type?: string) =>
  String(type || '--')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, l => l.toUpperCase());

const formatDateTime = (value?: string) => {
  if (!value) return '--';
  return new Date(value).toLocaleString();
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 10,
    marginHorizontal: 12,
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

  title: {
    fontSize: 24,
    fontWeight: '700',
    padding: 16,
  },

  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    justifyContent: 'space-between',
    alignItems: 'stretch',
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    minHeight: 120,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    justifyContent: 'space-between',
  },

  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },

  statTitle: {
    flex: 1,
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
    marginRight: 4,
  },

  statValue: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
  },

  statSubtext: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 6,
  },

  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  section: {
    backgroundColor: '#e6eeff',
    borderRadius: 12,
    padding: 15,
    margin: 15,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },

  alertCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },

  alertId: {
    fontWeight: '700',
  },

  device: {
    marginTop: 5,
  },

  type: {
    color: '#555',
    marginTop: 4,
  },

  time: {
    color: '#888',
    marginTop: 4,
    fontSize: 12,
  },

  filterContainer: {
    marginHorizontal: 15,
    marginBottom: 10,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    overflow: 'hidden',
  },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },

  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },

  statusBadge: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },

  preferenceItem: {
    backgroundColor: '#F5F5F5',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  preferenceCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  preferenceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  preferenceIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(0,122,255,0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },

  preferenceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },

  toggleBadge: {
    minWidth: 50,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },

  toggleText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },

  dateBox: {
    width: '48%',
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 14,
    marginBottom: 10,
    justifyContent: 'center',
  },

  dateLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 4,
  },

  dateValue: {
    fontSize: 14,
    color: '#111',
    fontWeight: '500',
  },

  modalText: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
  },

  recentCard: {
    backgroundColor: '#F5F5F5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
  },

  pageButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },

  disabledButton: {
    opacity: 0.4,
  },

  pageButtonText: {
    color: '#fff',
    fontWeight: '600',
  },

  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,.4)',
    justifyContent: 'center',
    padding: 20,
  },

  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 15,
  },

  closeBtn: {
    backgroundColor: '#007AFF',
    marginTop: 20,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  modalSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 10,
    color: '#111',
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },

  modalLabel: {
    fontSize: 11,
    color: '#64748B',
    letterSpacing: 1.5,
    fontWeight: '600',
  },

  closeIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },

  infoGrid: {
    gap: 12,
  },

  infoCard: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },

  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
    color: '#111827',
  },

  infoItem: {
    fontSize: 13,
    color: '#475569',
    marginBottom: 8,
  },

  snapshotSection: {
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },

  recommendationItem: {
    fontSize: 13,
    color: '#475569',
    marginTop: 8,
    lineHeight: 20,
  },

  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  metricCard: {
    width: '48%',
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },

  metricLabel: {
    color: '#666',
    fontSize: 12,
  },

  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },

  closeBtnText: {
    color: '#fff',
    fontWeight: '700',
  },

  panelHeader: {
    marginBottom: 12,
  },

  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },

  recentTime: {
    fontSize: 12,
    color: '#888',
  },

  recentFeedCard: {
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 10,
  },

  recentTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
  },

  recentDevice: {
    fontSize: 13,
    color: '#666',
    marginTop: 2,
  },

  emptyText: {
    color: '#888',
  },

  recommendationCard: {
    backgroundColor: '#F5F5F5',
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },

  recommendationTitle: {
    fontWeight: '700',
    fontSize: 14,
  },

  recommendationSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
    marginBottom: 6,
  },

  historyHeader: {
    marginBottom: 12,
  },

  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  historyCard: {
    width: '48%',
    backgroundColor: '#F5F5F5',
    padding: 15,
    borderRadius: 10,
  },

  historyLabel: {
    color: '#666',
    marginBottom: 8,
  },

  historyValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  tableHeader: {
    marginBottom: 15,
  },

  filtersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 15,
  },

  filterBox: {
    width: '48%',
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    marginBottom: 10,
  },

  tableRowHeader: {
    flexDirection: 'row',
    backgroundColor: '#DCE8FF',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    paddingVertical: 12,
  },

  headerCell: {
    fontWeight: '700',
    color: '#333',
    paddingHorizontal: 10,
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
    paddingVertical: 12,
  },

  tableCell: {
    paddingHorizontal: 10,
    color: '#333',
  },

  deviceName: {
    fontWeight: '600',
    color: '#222',
  },

  serialNumber: {
    fontSize: 11,
    color: '#888',
  },

  viewBtn: {
    width: 80,
    alignItems: 'center',
  },

  pageText: {
    fontWeight: '600',
    color: '#333',
  },
});

export default AlertsScreen;
