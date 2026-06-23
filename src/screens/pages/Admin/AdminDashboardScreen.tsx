import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import {
  getDashboardSummary,
  getSocDistribution,
  getFleetSummary,
  getDevices,
  getRecentAlerts,
  getSocTrend,
} from '../../../api/dashboard';
import { liveStreamService } from '../../../api/liveStreamService';
import { useNavigation } from '@react-navigation/native';

const AdminDashboardScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [summary, setSummary] = useState<any>({});
  const [socDistribution, setSocDistribution] = useState<any[]>([]);
  const [fleetSummary, setFleetSummary] = useState<any>({});
  const [devices, setDevices] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [socTrend, setSocTrend] = useState<any[]>([]);
  const navigation = useNavigation();

  const [userProfile, setUserProfile] = useState({
    userName: 'Admin User',
    initials: 'AU',
  });

  useEffect(() => {
    const init = async () => {
      try {
        await Promise.all([loadDashboard(), loadUser()]);

        liveStreamService.connect(
          (data: any) => {
            console.log('LIVE DATA =>', data);

            setSocTrend(prev => {
              const updated = [...prev, data];
              return updated.slice(-20);
            });

            if (data && Array.isArray(data.alerts) && data.alerts.length > 0) {
              setAlerts(prev => [...data.alerts, ...prev]);
            }
          },
          (err: any) => {
            console.log('LIVE STREAM ERROR =>', err);
          },
        );
      } catch (err) {
        console.log('INIT ERROR =>', err);
      }
    };

    init();

    return () => {
      liveStreamService.disconnect();
    };
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [summaryRes, socRes, fleetRes, deviceRes, alertRes] =
        await Promise.all([
          getDashboardSummary(),
          getSocDistribution(),
          getFleetSummary(),
          getDevices(),
          getRecentAlerts(),
        ]);

      console.log('SUMMARY OK');
      console.log('SOC OK');
      console.log('FLEET OK');
      console.log('DEVICES OK');
      console.log('ALERTS OK');

      setSummary(summaryRes?.data?.data ?? {});
      setFleetSummary(fleetRes?.data?.data ?? {});

      // ---------------- SOC ----------------

      const socArray = Array.isArray(socRes?.data?.data)
        ? socRes.data.data
        : [];

      const socData = socArray.map((item: any, index: number) => ({
        label: item?.range || item?.label || 'Unknown',
        count: Number(item?.count || 0),
        pct: Number(item?.pct || item?.percentage || 0),
        color: ['#FF5252', '#FF9800', '#FFEB3B', '#4CAF50', '#00E676'][
          index % 5
        ],
      }));

      setSocDistribution(socData);

      // ---------------- DEVICES ----------------

      const deviceArray = Array.isArray(deviceRes?.data?.data)
        ? deviceRes.data.data
        : [];

      const deviceData = deviceArray.map((device: any) => {
        const telemetry =
          device?.latestTelemetry || device?.telemetry?.[0] || {};

        const soc = Number(telemetry?.soc || 0);

        let socColor = '#FF5252';

        if (soc >= 80) {
          socColor = '#00E676';
        } else if (soc >= 50) {
          socColor = '#FFB300';
        }

        return {
          ...device,
          soc,
          socColor,
          statusColor: device?.status === 'ONLINE' ? '#00E676' : '#FF5252',
          voltage: telemetry?.voltage ?? '--',
          current: telemetry?.current ?? '--',
          temperature: telemetry?.temperature ?? '--',
        };
      });

      setDevices(deviceData);

      // ---------------- ALERTS ----------------

      const alertData = Array.isArray(alertRes?.data?.data)
        ? alertRes.data.data
        : [];

      setAlerts(alertData);

      // ---------------- TREND ----------------

      try {
        const trendRes = await getSocTrend();

        const trendData = Array.isArray(trendRes?.data?.data)
          ? trendRes.data.data
          : [];

        setSocTrend(
          trendData.map((item: any) => ({
            time:
              item?.time || item?.timestamp || new Date().toLocaleTimeString(),
            soc: Number(item?.soc || 0),
            alerts: [],
          })),
        );
      } catch (err) {
        console.log('SOC TREND ERROR =>', err);
      }
    } catch (err) {
      console.log('LOAD DASHBOARD ERROR =>', err);
    } finally {
      setLoading(false);
    }
  };

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user');

      if (!storedUser) {
        return;
      }

      const user = JSON.parse(storedUser);

      const userName =
        user?.fullName || user?.name || user?.email?.split('@')[0] || 'Admin';

      const initials = userName
        .split(' ')
        .map((item: string) => item?.charAt(0))
        .join('')
        .toUpperCase();

      setUserProfile({
        userName,
        initials,
      });
    } catch (err) {
      console.log('LOAD USER ERROR =>', err);
    }
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      await loadDashboard();
    } catch (err) {
      console.log('REFRESH ERROR =>', err);
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>
              Welcome, {userProfile.userName}
            </Text>

            <Text style={styles.welcomeSubText}>
              Battery Management Dashboard
            </Text>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.profile}>
              <Text style={styles.profileText}>{userProfile.initials}</Text>
            </View>
          </View>
        </View>

        <View style={styles.titleBox}>
          <Text style={styles.title}>Dashboard Overview</Text>

          <Text style={styles.subTitle}>Real-time overview of all systems</Text>
        </View>

        <View style={styles.filterBox}>
          <Text style={styles.filterText}>All Devices</Text>
        </View>

        <View style={styles.cardRow}>
          <View style={[styles.card, { borderTopColor: '#00E676' }]}>
            <Text style={styles.cardTitle}>Average SOC</Text>

            <Text style={styles.bigValue}>
              {summary?.averageSOC ?? summary?.avgSoc ?? 0}%
            </Text>

            <Text style={styles.smallGreen}>↑ 6% from yesterday</Text>
          </View>

          <View style={[styles.card, { borderTopColor: '#448AFF' }]}>
            <Text style={styles.cardTitle}>Total Capacity</Text>

            <Text style={styles.bigValue}>
              {summary?.totalCapacityMWh ?? summary?.totalCapacity ?? 0}
            </Text>

            <Text style={styles.smallGreen}>
              ↑ {summary?.capacityChangeTodayKWh ?? 0} kWh today
            </Text>
          </View>
        </View>

        <View style={styles.cardRow}>
          <View style={[styles.card, { borderTopColor: '#FF5252' }]}>
            <Text style={styles.cardTitle}>Active Alerts</Text>

            <Text style={styles.bigValue}>{summary?.totalAlerts ?? 0}</Text>

            <Text style={styles.smallRed}>
              {summary?.criticalAlerts ?? 0} Critical ·{' '}
              {summary?.warningAlerts ?? 0} Warnings
            </Text>
          </View>

          <View style={[styles.card, { borderTopColor: '#FFB300' }]}>
            <Text style={styles.cardTitle}>Total Devices</Text>

            <Text style={styles.bigValue}>
              {summary?.totalDevices ?? devices.length}
            </Text>

            <Text style={styles.smallGreen}>
              {summary?.onlineDevices ?? 0} Online
            </Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOC Distribution</Text>

          {/* Top Colored Range Bars */}
          <View
            style={{
              flexDirection: 'row',
              marginTop: 20,
              marginBottom: 20,
              justifyContent: 'space-between',
            }}
          >
            {socDistribution.map((item, index) => (
              <View
                key={index}
                style={{
                  flex: 1,
                  height: 5,
                  backgroundColor: item.color,
                  borderRadius: 5,
                  marginHorizontal: 2,
                }}
              />
            ))}
          </View>

          {/* Legend */}
          {socDistribution.map((item, index) => (
            <View key={index} style={styles.legendRow}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: item.color,
                    marginRight: 10,
                  }}
                />

                <Text>{item.label}</Text>
              </View>

              <Text>
                {item.count} ({item.pct}%)
              </Text>
            </View>
          ))}

          <View
            style={{
              marginTop: 20,
              backgroundColor: '#E8FFF0',
              padding: 16,
              borderRadius: 12,
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: 30,
                fontWeight: '700',
                color: '#00E676',
              }}
            >
              {summary?.totalDevices ?? devices.length}
            </Text>

            <Text>Total Devices</Text>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Device Status</Text>
            <Text style={styles.link}>VIEW ALL</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeadCell, { width: 140 }]}>
                  Device Name
                </Text>

                <Text style={[styles.tableHeadCell, { width: 70 }]}>SOC</Text>

                <Text style={[styles.tableHeadCell, { width: 80 }]}>
                  Voltage
                </Text>

                <Text style={[styles.tableHeadCell, { width: 80 }]}>
                  Current
                </Text>

                <Text style={[styles.tableHeadCell, { width: 100 }]}>
                  Temperature
                </Text>

                <Text style={[styles.tableHeadCell, { width: 90 }]}>
                  Status
                </Text>
              </View>

              {devices.length > 0 ? (
                devices.map((device, index) => (
                  <View key={device.id || index} style={styles.tableRow}>
                    <Text
                      style={[styles.tableCell, { width: 140 }]}
                      numberOfLines={1}
                    >
                      {device.deviceName || device.name}
                    </Text>

                    <Text style={[styles.tableCell, { width: 70 }]}>
                      {device.soc}%
                    </Text>

                    <Text style={[styles.tableCell, { width: 80 }]}>
                      {device.voltage}
                    </Text>

                    <Text style={[styles.tableCell, { width: 80 }]}>
                      {device.current}
                    </Text>

                    <Text style={[styles.tableCell, { width: 100 }]}>
                      {device.temperature}°C
                    </Text>

                    <Text
                      style={[
                        styles.tableCell,
                        {
                          width: 90,
                          color: device.statusColor,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {device.status}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={{ paddingVertical: 20 }}>No Devices Found</Text>
              )}
            </View>
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fleet Summary</Text>

          <View style={{ marginTop: 10 }}>
            <View style={styles.summaryRow}>
              <Text>Total Devices</Text>

              <Text style={styles.summaryValue}>
                {fleetSummary?.totalDevices ??
                  summary?.totalDevices ??
                  devices.length}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text>Online Devices</Text>

              <Text style={[styles.summaryValue, { color: '#00E676' }]}>
                {fleetSummary?.onlineDevices ?? summary?.onlineDevices ?? 0}
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <Text>Total Alerts</Text>

              <Text style={[styles.summaryValue, { color: '#FF5252' }]}>
                {fleetSummary?.totalAlerts ??
                  summary?.totalAlerts ??
                  alerts.length}
              </Text>
            </View>

            <View
              style={{
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: '#EEE',
              }}
            >
              <Text style={{ color: '#00E676' }}>
                ● System Status: All Systems Operational
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>SOC Trend (All Devices)</Text>
            <Text style={{ color: '#00E676' }}>24 Hours</Text>
          </View>

          {socTrend.length > 0 ? (
            <LineChart
              data={{
                labels:
                  socTrend.length > 0
                    ? socTrend.map(item => item?.time || '--')
                    : ['--'],

                datasets: [
                  {
                    data:
                      socTrend.length > 0
                        ? socTrend.map(item => Number(item?.soc || 0))
                        : [0],
                  },
                ],
              }}
              width={Dimensions.get('window').width - 60}
              height={220}
              yAxisInterval={1}
              withDots
              withInnerLines
              withOuterLines={false}
              withShadow={false}
              bezier
              chartConfig={{
                backgroundGradientFrom: '#FFFFFF',
                backgroundGradientTo: '#FFFFFF',
                decimalPlaces: 0,

                color: () => '#00E676',

                labelColor: () => '#666',

                propsForDots: {
                  r: '4',
                  strokeWidth: '2',
                  stroke: '#00E676',
                },

                propsForBackgroundLines: {
                  strokeDasharray: '4',
                  stroke: '#E5E5E5',
                },
              }}
              style={{
                marginTop: 15,
                borderRadius: 12,
              }}
            />
          ) : (
            <Text style={{ marginTop: 15 }}>No Trend Data</Text>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>

          {alerts.length > 0 ? (
            alerts.map((alert: any, index: number) => (
              <View
                key={alert.id || index}
                style={[
                  styles.alertCard,
                  {
                    borderLeftWidth: 4,
                    borderLeftColor:
                      alert.severity === 'CRITICAL' ? '#FF5252' : '#FFB300',
                  },
                ]}
              >
                <Text style={{ fontWeight: '700' }}>
                  {alert.title || alert.alertType || 'Alert'}
                </Text>

                <Text style={{ marginTop: 5 }}>{alert.message}</Text>
              </View>
            ))
          ) : (
            <Text>No Recent Alerts</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AdminDashboardScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7FB',
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  batteryIcon: {
    marginRight: 12,
  },

  profile: {
    marginLeft: 12,
    backgroundColor: '#2F6BFF',
    padding: 8,
    borderRadius: 8,
  },

  profileText: {
    color: '#fff',
    fontWeight: '700',
  },

  titleBox: {
    paddingHorizontal: 16,
  },

  title: {
    fontSize: 22,
    fontWeight: '700',
  },

  subTitle: {
    color: '#777',
    marginTop: 4,
  },

  filterBox: {
    backgroundColor: '#fff',
    alignSelf: 'center',
    padding: 10,
    marginTop: 12,
    borderRadius: 10,
  },

  filterText: {
    fontWeight: '600',
  },

  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 12,
  },

  card: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    borderTopWidth: 4,
  },

  cardTitle: {
    color: '#888',
    fontSize: 12,
  },

  bigValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 8,
  },

  smallGreen: {
    color: 'green',
    marginTop: 4,
  },

  smallRed: {
    color: 'red',
    marginTop: 4,
  },

  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
    padding: 14,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },

  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  deviceCard: {
    marginTop: 10,
    backgroundColor: '#F9FAFF',
    padding: 12,
    borderRadius: 10,
  },

  deviceTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },

  online: {
    color: 'green',
    marginBottom: 4,
  },

  warning: {
    color: 'orange',
    marginBottom: 4,
  },

  link: {
    color: '#2F6BFF',
  },

  summaryBox: {
    marginTop: 10,
  },

  alertCard: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#FFF6F6',
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111',
  },

  welcomeSubText: {
    color: '#777',
    marginTop: 4,
  },

  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  summaryValue: {
    fontWeight: '700',
  },
  offline: {
    color: '#FF5252',
  },

  deviceInfo: {
    marginTop: 4,
    color: '#555',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingBottom: 10,
    marginTop: 15,
  },

  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },

  tableHeadCell: {
    fontWeight: '700',
    fontSize: 12,
    color: '#777',
  },

  tableCell: {
    fontSize: 13,
    color: '#333',
  },
});
