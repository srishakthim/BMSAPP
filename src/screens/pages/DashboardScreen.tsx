import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { liveStreamService } from '../../api/liveStreamService';
import { getSocTrend } from '../../api/dashboard';
import {
  getDashboardSummary,
  getSocDistribution,
  getFleetSummary,
  getMyDevices,
  getRecentAlerts,
} from '../../api/dashboard';
import { Dimensions } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import Modal from 'react-native-modal';
import { Picker } from '@react-native-picker/picker';
import { registerDevice } from '../../api/devices';

const screenWidth = Dimensions.get('window').width;

const DashboardScreen = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [summary, setSummary] = useState<any>({});
  const [devices, setDevices] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [socDistribution, setSocDistribution] = useState<any[]>([]);
  const [socTrend, setSocTrend] = useState<any[]>([]);
  const [fleetSummary, setFleetSummary] = useState<any>({});
  const [userProfile, setUserProfile] = useState({
    userName: 'User',
    initials: 'U',
  });
  const [showAddDevice, setShowAddDevice] = useState(false);

  const [deviceForm, setDeviceForm] = useState({
    deviceId: '',
    deviceName: '',
    dataSubscription: '',
    batteryType: '',
  });

  useEffect(() => {
    const init = async () => {
      await loadDashboard();
      await loadUser();

      liveStreamService.connect(
        data => {
          if (data?.soc) {
            setSocTrend(prev =>
              [
                ...prev,
                {
                  time: new Date().getHours() + ':00',
                  soc: Number(data.soc),
                },
              ].slice(-20),
            );
          }

          if (Array.isArray(data.alerts) && data.alerts.length > 0) {
            const formattedAlerts = data.alerts.map((alert: any) => ({
              id: alert.id,
              title: alert.title || alert.message || 'Alert',
              sub: alert.device?.deviceName || 'Unknown Device',
              time: 'Just now',
              type: alert.severity === 'CRITICAL' ? 'critical' : 'warning',
            }));

            setAlerts(prev => [...formattedAlerts, ...prev].slice(0, 20));
          }
        },
        error => {
          console.log(error);
        },
      );
    };

    init();

    return () => {
      liveStreamService.disconnect();
    };
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [summaryRes, fleetRes, deviceRes, alertRes, socRes, trendRes] =
        await Promise.all([
          getDashboardSummary(),
          getFleetSummary(),
          getMyDevices(), // use my devices
          getRecentAlerts(),
          getSocDistribution(),
          getSocTrend(),
        ]);

      /* Summary */
      setSummary(summaryRes.data?.data || summaryRes.data);

      /* Fleet */
      setFleetSummary(fleetRes.data?.data || fleetRes.data);

      /* Devices */
      const deviceData = deviceRes.data?.data || deviceRes.data || [];

      const formattedDevices = deviceData.map((device: any) => {
        const latest = device.telemetry?.[0];

        const soc = latest?.soc || 0;

        return {
          id: device.id,
          name: device.deviceName,
          deviceName: device.deviceName,

          soc,

          voltage: latest?.voltage || 0,
          current: latest?.current || 0,
          temperature: latest?.temperature || 0,

          status: device.status,

          statusColor: device.status === 'ONLINE' ? '#00E676' : '#FF5252',

          socColor: soc >= 80 ? '#00E676' : soc >= 40 ? '#FFB300' : '#FF5252',
        };
      });

      setDevices(formattedDevices);

      /* Alerts */
      const alertData = alertRes.data?.data || alertRes.data || [];

      setAlerts(
        alertData.map((alert: any) => ({
          id: alert.id,
          title: alert.title || alert.message || 'Alert',
          sub: alert.device?.deviceName || 'Unknown Device',
          time: 'Recently',
          type: alert.severity === 'CRITICAL' ? 'critical' : 'battery',
        })),
      );

      /* SOC Distribution */
      const socDistributionData = socRes.data?.data || socRes.data || {};

      const formattedSoc = [
        {
          label: '0-20%',
          count: socDistributionData['0-20'] || 0,
          color: '#FF5252',
        },
        {
          label: '20-40%',
          count: socDistributionData['20-40'] || 0,
          color: '#FF8C00',
        },
        {
          label: '40-60%',
          count: socDistributionData['40-60'] || 0,
          color: '#FFB300',
        },
        {
          label: '60-80%',
          count: socDistributionData['60-80'] || 0,
          color: '#4CAF50',
        },
        {
          label: '80-100%',
          count: socDistributionData['80-100'] || 0,
          color: '#00E676',
        },
      ];

      setSocDistribution(formattedSoc);

      /* SOC Trend */
      const trendData = trendRes.data?.data || trendRes.data || [];

      setSocTrend(
        trendData.map((item: any) => ({
          time: new Date(item.recordedAt).getHours() + ':00',
          soc: Math.round(item.value),
        })),
      );
    } catch (err) {
      console.log('DASHBOARD ERROR =>', err);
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
        user.fullName || user.name || user.email?.split('@')[0] || 'User';

      const initials = userName
        .split(' ')
        .map((x: string) => x[0])
        .join('')
        .toUpperCase();

      setUserProfile({
        userName,
        initials,
      });
    } catch (error) {
      console.log(error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  const assignedDevices = devices.length;

  const averageSoc = assignedDevices
    ? Math.round(
        devices.reduce((sum, item) => sum + item.soc, 0) / assignedDevices,
      )
    : 0;

  const onlineDevices = devices.filter(item => item.status === 'ONLINE').length;

  const excellentDevices = devices.filter(item => item.soc >= 80).length;

  const goodDevices = devices.filter(
    item => item.soc >= 40 && item.soc < 80,
  ).length;

  const handleAddDevice = async () => {
    const { deviceId, deviceName, dataSubscription, batteryType } = deviceForm;

    if (!deviceId || !deviceName || !dataSubscription || !batteryType) {
      console.log('Please fill all fields');
      return;
    }

    try {
      await registerDevice(deviceForm);

      setShowAddDevice(false);

      setDeviceForm({
        deviceId: '',
        deviceName: '',
        dataSubscription: '',
        batteryType: '',
      });

      await loadDashboard();

      console.log('Device Added Successfully');
    } catch (err: any) {
      console.log('ADD DEVICE ERROR =>', err?.response?.data || err);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Icon name="menu" size={24} color="#111" />

          <View style={styles.headerRight}>
            <View style={styles.batteryIcon}>
              <Text>🔋</Text>
            </View>

            <Icon name="search" size={22} color="#111" />

            <View style={styles.profile}>
              <Text style={styles.profileText}>{userProfile.initials}</Text>
            </View>
          </View>
        </View>

        <View style={styles.titleBox}>
          <Text style={styles.title}>My Battery Dashboard</Text>

          <Text style={styles.subTitle}>
            Real-time overview of {userProfile.userName} assigned battery
            systems
          </Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginHorizontal: 16,
            marginTop: 12,
          }}
        >
          <TouchableOpacity
            onPress={() => setShowAddDevice(true)}
            style={{
              backgroundColor: '#2F6BFF',
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 10,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '600' }}>
              + Add Device
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              backgroundColor: '#fff',
              paddingHorizontal: 14,
              paddingVertical: 10,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: '#E5E7EB',
            }}
          >
            <Text style={{ fontWeight: '600' }}>My Devices</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.filterBox}>
          <Text style={styles.filterText}>All Devices</Text>
        </View>

        <View style={styles.cardRow}>
          <View style={[styles.card, { borderTopColor: '#00E5FF' }]}>
            <Text style={styles.cardTitle}>My Average SOC</Text>

            <Text style={styles.bigValue}>{averageSoc}%</Text>
          </View>

          <View style={[styles.card, { borderTopColor: '#2F6BFF' }]}>
            <Text style={styles.cardTitle}>Assigned Devices</Text>

            <Text style={styles.bigValue}>{assignedDevices}</Text>

            <Text style={styles.smallGreen}>{onlineDevices} Online</Text>
          </View>
        </View>

        <View style={styles.cardRow}>
          <View
            style={[
              styles.card,
              {
                borderTopColor: '#FF4D4D',
              },
            ]}
          >
            <Text style={styles.cardTitle}>Active Alerts</Text>

            <Text style={styles.bigValue}>{alerts.length}</Text>

            <Text style={styles.smallRed}>
              {summary?.criticalAlerts ?? 0} Critical ·{' '}
              {summary?.warningAlerts ?? 0} Warnings
            </Text>
          </View>

          <View
            style={[
              styles.card,
              {
                borderTopColor: '#00E676',
              },
            ]}
          >
            <Text style={styles.cardTitle}>Live Sessions</Text>

            <Text style={styles.bigValue}>{onlineDevices}</Text>

            <Text style={styles.smallGreen}>Monitoring Now</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOC Distribution</Text>

          {socDistribution.length > 0 ? (
            socDistribution.map((item: any, index: number) => (
              <View key={index} style={styles.legendRow}>
                <Text>{item.label ?? 'Range'}</Text>

                <Text>{item.count ?? 0}</Text>
              </View>
            ))
          ) : (
            <Text>No Data</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOC Trend</Text>

          {socTrend.length > 0 ? (
            <LineChart
              data={{
                labels: socTrend.map(item => item.time),
                datasets: [
                  {
                    data: socTrend.map(item => item.soc),
                  },
                ],
              }}
              width={screenWidth - 60}
              height={220}
              yAxisSuffix="%"
              chartConfig={{
                backgroundColor: '#fff',
                backgroundGradientFrom: '#fff',
                backgroundGradientTo: '#fff',
                decimalPlaces: 0,
                color: opacity => `rgba(47,107,255,${opacity})`,
                labelColor: opacity => `rgba(0,0,0,${opacity})`,
              }}
              bezier
              style={{
                marginTop: 10,
                borderRadius: 12,
              }}
            />
          ) : (
            <Text>No Trend Data</Text>
          )}
        </View>
        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>My Device Status</Text>

            <TouchableOpacity>
              <Text style={styles.link}>View Devices</Text>
            </TouchableOpacity>
          </View>

          {devices.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View>
                {/* Table Header */}
                <View style={styles.tableHeader}>
                  <Text style={[styles.headerCell, { width: 150 }]}>
                    DEVICE NAME
                  </Text>

                  <Text style={[styles.headerCell, { width: 100 }]}>SOC</Text>

                  <Text style={[styles.headerCell, { width: 90 }]}>
                    VOLTAGE
                  </Text>

                  <Text style={[styles.headerCell, { width: 90 }]}>
                    CURRENT
                  </Text>

                  <Text style={[styles.headerCell, { width: 120 }]}>
                    TEMPERATURE
                  </Text>

                  <Text style={[styles.headerCell, { width: 100 }]}>
                    STATUS
                  </Text>
                </View>

                {/* Table Rows */}
                {devices.map((device: any) => (
                  <View key={device.id} style={styles.tableRow}>
                    {/* Device Name */}
                    <Text style={[styles.deviceNameCell, { width: 150 }]}>
                      {device.deviceName}
                    </Text>

                    {/* SOC */}
                    <View style={{ width: 100 }}>
                      <View style={styles.socBarBg}>
                        <View
                          style={[
                            styles.socBarFill,
                            {
                              width: `${device.soc}%`,
                              backgroundColor: device.socColor,
                            },
                          ]}
                        />
                      </View>

                      <Text style={styles.socText}>{device.soc}%</Text>
                    </View>

                    {/* Voltage */}
                    <Text style={[styles.cellText, { width: 90 }]}>
                      {device.voltage} V
                    </Text>

                    {/* Current */}
                    <Text style={[styles.cellText, { width: 90 }]}>
                      {device.current} A
                    </Text>

                    {/* Temperature */}
                    <Text style={[styles.cellText, { width: 120 }]}>
                      {device.temperature} °C
                    </Text>

                    {/* Status */}
                    <View
                      style={{
                        width: 100,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      <View
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          backgroundColor: device.statusColor,
                          marginRight: 6,
                        }}
                      />

                      <Text
                        style={{
                          color: device.statusColor,
                          fontWeight: '700',
                          fontSize: 12,
                        }}
                      >
                        {device.status}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : (
            <Text>No Devices Found</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fleet Summary</Text>

          <View style={styles.summaryBox}>
            <View style={styles.legendRow}>
              <Text>Assigned Devices</Text>
              <Text>{assignedDevices}</Text>
            </View>

            <View style={styles.legendRow}>
              <Text>Excellent</Text>
              <Text style={{ color: '#00E676' }}>{excellentDevices}</Text>
            </View>

            <View style={styles.legendRow}>
              <Text>Good</Text>
              <Text style={{ color: '#FFB300' }}>{goodDevices}</Text>
            </View>

            <View
              style={{
                marginTop: 15,
                flexDirection: 'row',
                alignItems: 'center',
              }}
            >
              <View
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 8,
                  backgroundColor: '#00E676',
                  marginRight: 6,
                }}
              />

              <Text>
                Fleet Health :
                <Text
                  style={{
                    color:
                      averageSoc >= 80
                        ? '#00E676'
                        : averageSoc >= 40
                        ? '#FFB300'
                        : '#FF5252',
                  }}
                >
                  {averageSoc >= 80
                    ? ' Excellent'
                    : averageSoc >= 40
                    ? ' Good'
                    : ' Critical'}
                </Text>
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fleet Health Overview</Text>

          <View style={styles.cardRow}>
            <View
              style={[
                styles.card,
                {
                  borderTopColor: '#00E676',
                },
              ]}
            >
              <Text style={styles.cardTitle}>Excellent</Text>
              <Text style={styles.bigValue}>{excellentDevices}</Text>
            </View>

            <View
              style={[
                styles.card,
                {
                  borderTopColor: '#FFB300',
                },
              ]}
            >
              <Text style={styles.cardTitle}>Good</Text>
              <Text style={styles.bigValue}>{goodDevices}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.rowBetween}>
            <Text style={styles.sectionTitle}>Recent Alerts</Text>
          </View>

          {alerts.length > 0 ? (
            alerts.map((alert: any, index: number) => (
              <View key={alert.id || index} style={styles.alertCard}>
                <Text style={styles.alertTitle}>{alert.title}</Text>

                <Text style={styles.alertSub}>{alert.sub}</Text>

                <Text style={styles.alertTime}>{alert.time}</Text>
              </View>
            ))
          ) : (
            <Text>No Recent Alerts</Text>
          )}
        </View>
      </ScrollView>
      <Modal
        isVisible={showAddDevice}
        onBackdropPress={() => setShowAddDevice(false)}
      >
        <View
          style={{
            backgroundColor: '#fff',
            padding: 20,
            borderRadius: 12,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 15,
            }}
          >
            <Text
              style={{
                fontSize: 18,
                fontWeight: '700',
              }}
            >
              Add Device
            </Text>

            <TouchableOpacity onPress={() => setShowAddDevice(false)}>
              <Icon name="x" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Device ID */}
          <TextInput
            placeholder="Device ID"
            placeholderTextColor="#9CA3AF"
            value={deviceForm.deviceId}
            onChangeText={text =>
              setDeviceForm({
                ...deviceForm,
                deviceId: text,
              })
            }
            style={styles.input}
          />

          {/* Device Name */}
          <TextInput
            placeholder="Device Name"
            placeholderTextColor="#9CA3AF"
            value={deviceForm.deviceName}
            onChangeText={text =>
              setDeviceForm({
                ...deviceForm,
                deviceName: text,
              })
            }
            style={styles.input}
          />

          {/* Data Subscription */}
          <TextInput
            placeholder="Data Subscription"
            placeholderTextColor="#9CA3AF"
            value={deviceForm.dataSubscription}
            onChangeText={text =>
              setDeviceForm({
                ...deviceForm,
                dataSubscription: text,
              })
            }
            style={styles.input}
          />

          {/* Battery Type */}
          <View
            style={{
              borderWidth: 1,
              borderColor: '#E5E7EB',
              borderRadius: 10,
              marginBottom: 12,
            }}
          >
            <Picker
              selectedValue={deviceForm.batteryType}
              onValueChange={value =>
                setDeviceForm({
                  ...deviceForm,
                  batteryType: value,
                })
              }
            >
              <Picker.Item
                label="Select Battery Type"
                value=""
                color="#9CA3AF"
              />
              <Picker.Item label="Lithium Iron" value="LITHIUM_IRON" color="#9CA3AF" />
              <Picker.Item
                label="Lithium Iron Phosphate"
                value="LITHIUM_IRON_PHOSPHATE"
                color="#9CA3AF"
              />
              <Picker.Item
                label="Nickel Metal Hydride"
                value="NICKEL_METAL_HYDRIDE"
                color="#9CA3AF"
              />
              <Picker.Item
                label="Lead Acid Batteries"
                value="LEAD_ACID_BATTERIES"
                color="#9CA3AF"
              />
            </Picker>
          </View>

          <TouchableOpacity
            style={{
              backgroundColor: '#2F6BFF',
              padding: 12,
              borderRadius: 10,
            }}
            onPress={handleAddDevice}
          >
            <Text
              style={{
                color: '#fff',
                textAlign: 'center',
                fontWeight: '700',
              }}
            >
              Add Device
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default DashboardScreen;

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

  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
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
  alertTitle: {
    fontWeight: '700',
    color: '#111',
  },

  alertSub: {
    color: '#666',
    marginTop: 4,
  },

  alertTime: {
    color: '#999',
    fontSize: 12,
    marginTop: 4,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    marginVertical: 8,
  },

  progressFill: {
    height: 8,
    borderRadius: 10,
  },
  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 12,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  headerCell: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },

  deviceNameCell: {
    fontSize: 12,
    fontWeight: '600',
    color: '#111827',
  },

  cellText: {
    fontSize: 12,
    color: '#64748B',
  },

  socBarBg: {
    height: 6,
    borderRadius: 10,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },

  socBarFill: {
    height: 6,
    borderRadius: 10,
  },

  socText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
});
