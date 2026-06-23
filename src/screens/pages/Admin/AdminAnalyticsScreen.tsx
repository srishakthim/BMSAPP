// AnalyticsScreen.tsx

import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LineChart, PieChart, BarChart } from 'react-native-chart-kit';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import Icon from 'react-native-vector-icons/Feather';
import {
  getDashboardSummary,
  getFleetSummary,
  getSocTrend,
  getTemperatureTrend,
  getVoltageTrend,
  getCurrentTrend,
  getAlertAnalytics,
  getDeviceComparison,
} from '../../../api/analyticsService';
import { Alert, Platform, PermissionsAndroid } from 'react-native';
import API_URLS from '../../../api/config';
import AsyncStorage from '@react-native-async-storage/async-storage';

const screenWidth = Dimensions.get('window').width;

const COLORS = {
  green: '#00C853',
  blue: '#2962FF',
  yellow: '#FFB300',
  red: '#D50000',
  purple: '#7B1FA2',

  card: '#FFFFFF',
  bg: '#F5F7FA',
  text: '#1A1A1A',
  sub: '#6B7280',
  border: '#E5E7EB',
};

export default function AnalyticsScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [range, setRange] = useState('24h');

  const [summary, setSummary] = useState<any>({});
  const [fleet, setFleet] = useState<any>({});
  const [alerts, setAlerts] = useState<any>(null);

  const [socTrend, setSocTrend] = useState<any[]>([]);
  const [tempTrend, setTempTrend] = useState<any[]>([]);
  const [voltageTrend, setVoltageTrend] = useState<any[]>([]);
  const [currentTrend, setCurrentTrend] = useState<any[]>([]);

  const [deviceComparison, setDeviceComparison] = useState<any[]>([]);

  useEffect(() => {
    void loadAnalytics();
  }, [range]);

  const exportCSV = async () => {
    try {
      const token = await AsyncStorage.getItem('token');

      const response = await fetch(`${API_URLS.BASE_URL}/reports/export`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to export report');
      }

      const csv = await response.text();

      const fileName = `bms-report-${Date.now()}.csv`;

      let filePath = '';

      if (Platform.OS === 'android') {
        filePath = `${RNFS.DownloadDirectoryPath}/${fileName}`;
      } else {
        filePath = `${RNFS.DocumentDirectoryPath}/${fileName}`;
      }

      await RNFS.writeFile(filePath, csv, 'utf8');

      Alert.alert(
        'Export Successful',
        `Report downloaded successfully.\n\nLocation:\n${filePath}`,
      );

      // Optional Share Sheet
      await Share.open({
        url: `file://${filePath}`,
        type: 'text/csv',
        failOnCancel: false,
      });
    } catch (err) {
      console.log('CSV Export Error:', err);
      Alert.alert('Export Failed', 'Unable to download report.');
    }
  };
  const normalizeResponse = (res: any) =>
    res?.data?.data ?? res?.data ?? res ?? {};

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      const [
        summaryRes,
        fleetRes,
        socRes,
        tempRes,
        voltRes,
        currentRes,
        alertRes,
        deviceRes,
      ] = await Promise.all([
        getDashboardSummary(),
        getFleetSummary(range),
        getSocTrend(range),
        getTemperatureTrend(range),
        getVoltageTrend(range),
        getCurrentTrend(range),
        getAlertAnalytics(range),
        getDeviceComparison(),
      ]);

      setSummary(normalizeResponse(summaryRes));
      setFleet(normalizeResponse(fleetRes));
      const alertData = normalizeResponse(alertRes);

      setAlerts({
        bySeverity: alertData?.bySeverity || [],
        byType: alertData?.byType || [],
      });

      const socData = normalizeResponse(socRes);

      setSocTrend(Array.isArray(socData) ? socData : socData?.trend || []);
      setTempTrend(normalizeResponse(tempRes) || []);
      setVoltageTrend(normalizeResponse(voltRes) || []);
      setCurrentTrend(normalizeResponse(currentRes) || []);

      const deviceData = normalizeResponse(deviceRes);

      setDeviceComparison(
        Array.isArray(deviceData) ? deviceData : deviceData?.devices || [],
      );

      console.log('SOC TREND', normalizeResponse(socRes));
      console.log('TEMP TREND', normalizeResponse(tempRes));
      console.log('VOLT TREND', normalizeResponse(voltRes));
      console.log('CURRENT TREND', normalizeResponse(currentRes));
      console.log('DEVICE COMPARISON', normalizeResponse(deviceRes));
    } catch (err) {
      console.log('Analytics Error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadAnalytics();
  }, [range]);

  const formatTime = (date: string) => {
    const d = new Date(date);

    if (range === '24h') {
      return `${d.getHours()}:00`;
    }

    return `${d.getMonth() + 1}/${d.getDate()}`;
  };

  const buildChartData = (data: any[], key: string) => {
    const safeData = (Array.isArray(data) ? data : [])
      .slice(-6)
      .map((item: any) => {
        const value = Number(item?.value ?? item?.[key] ?? 0);

        return Number.isFinite(value) ? value : 0;
      });

    return {
      labels: (Array.isArray(data) ? data : [])
        .slice(-6)
        .map((item: any) =>
          formatTime(item?.recordedAt || item?.createdAt || new Date()),
        ),

      datasets: [
        {
          data: safeData.length > 0 ? safeData : [0, 0, 0, 0, 0, 0],
        },
      ],
    };
  };

  const validHealthScores = deviceComparison
    .map((d: any) => Number(d.healthScore))
    .filter((v: number) => Number.isFinite(v));

  const fleetHealth =
    validHealthScores.length > 0
      ? Math.round(
          validHealthScores.reduce((a, b) => a + b, 0) /
            validHealthScores.length,
        )
      : 0;

  const socBuckets = [
    {
      label: '0-20',
      count: deviceComparison.filter((d: any) => {
        const soc = Number(d.soc);
        return Number.isFinite(soc) && soc < 20;
      }).length,
    },
    {
      label: '20-40',
      count: deviceComparison.filter((d: any) => {
        const soc = Number(d.soc);
        return Number.isFinite(soc) && soc >= 20 && soc < 40;
      }).length,
    },
    {
      label: '40-60',
      count: deviceComparison.filter((d: any) => {
        const soc = Number(d.soc);
        return Number.isFinite(soc) && soc >= 40 && soc < 60;
      }).length,
    },
    {
      label: '60-80',
      count: deviceComparison.filter((d: any) => {
        const soc = Number(d.soc);
        return Number.isFinite(soc) && soc >= 60 && soc < 80;
      }).length,
    },
    {
      label: '80-100',
      count: deviceComparison.filter((d: any) => {
        const soc = Number(d.soc);
        return Number.isFinite(soc) && soc >= 80;
      }).length,
    },
  ];

  const barData = socBuckets.map(item => {
    const count = Number(item.count);
    return Number.isFinite(count) ? count : 0;
  });

  const pieData =
    alerts?.bySeverity
      ?.filter(
        (item: any) =>
          Number.isFinite(Number(item.count)) && Number(item.count) > 0,
      )
      ?.map((item: any) => ({
        name: item.severity || 'Unknown',
        population: Number(item.count),
        color:
          item.severity === 'CRITICAL'
            ? COLORS.red
            : item.severity === 'WARNING'
            ? COLORS.yellow
            : COLORS.blue,
        legendFontColor: '#FFF',
        legendFontSize: 12,
      })) || [];

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.green} />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Fleet Analytics</Text>

      <Text style={styles.subtitle}>
        Historical trends & battery performance
      </Text>

      {/* Range */}

      <View style={styles.headerActions}>
        <View style={styles.rangeContainer}>
          {['24h', '7d', '30d'].map(item => (
            <TouchableOpacity
              key={item}
              style={[styles.rangeBtn, range === item && styles.activeRange]}
              onPress={() => setRange(item)}
            >
              <Text
                style={[styles.rangeText, range === item && { color: '#000' }]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ flexDirection: 'row' }}>
          <TouchableOpacity style={styles.actionBtn} onPress={loadAnalytics}>
            <Icon name="refresh-cw" size={16} color={COLORS.green} />
            <Text style={styles.actionText}>Refresh</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={exportCSV}>
            <Icon name="download" size={16} color={COLORS.blue} />
            <Text style={styles.actionText}>Export</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* KPI */}

      <View style={styles.cardGrid}>
        <StatCard
          title="Devices"
          value={summary.totalDevices || 0}
          icon="cpu"
          color={COLORS.yellow}
        />

        <StatCard
          title="Online"
          value={summary.onlineDevices || 0}
          icon="activity"
          color={COLORS.green}
        />

        <StatCard
          title="Avg SOC"
          value={`${summary.averageSOC || 0}%`}
          icon="battery"
          color={COLORS.green}
        />

        <StatCard
          title="Temperature"
          value={`${fleet?._avg?.temperature?.toFixed?.(1) || 0}°C`}
          icon="thermometer"
          color={COLORS.yellow}
        />

        <StatCard
          title="Voltage"
          value={`${fleet?._avg?.voltage?.toFixed?.(1) || 0}V`}
          icon="zap"
          color={COLORS.blue}
        />

        <StatCard
          title="Critical"
          value={summary.criticalAlerts || 0}
          icon="alert-triangle"
          color={COLORS.red}
        />

        <StatCard
          title="Fleet Health"
          value={`${fleetHealth}%`}
          icon="shield"
          color={fleetHealth > 80 ? COLORS.green : COLORS.red}
        />
      </View>

      <ChartCard title="SOC Trend">
        {socTrend?.length > 0 ? (
          <LineChart
            data={buildChartData(socTrend, 'soc')}
            width={screenWidth - 40}
            height={220}
            bezier
            chartConfig={chartConfig}
          />
        ) : (
          <Text style={styles.emptyText}>No alerts in this period</Text>
        )}
      </ChartCard>

      <ChartCard title="Temperature Trend">
        {tempTrend?.length > 0 ? (
          <LineChart
            data={buildChartData(tempTrend, 'temperature')}
            width={screenWidth - 40}
            height={220}
            bezier
            chartConfig={chartConfig}
          />
        ) : (
          <Text style={styles.emptyText}>No alerts in this period</Text>
        )}
      </ChartCard>

      <ChartCard title="Voltage Trend">
        {voltageTrend?.length > 0 ? (
          <LineChart
            data={buildChartData(voltageTrend, 'voltage')}
            width={screenWidth - 40}
            height={220}
            bezier
            chartConfig={chartConfig}
          />
        ) : (
          <Text style={styles.emptyText}>No alerts in this period</Text>
        )}
      </ChartCard>

      <ChartCard title="Current Consumption">
        {currentTrend?.length > 0 ? (
          <LineChart
            data={buildChartData(currentTrend, 'current')}
            width={screenWidth - 40}
            height={220}
            bezier
            chartConfig={chartConfig}
          />
        ) : (
          <Text style={styles.emptyText}>No alerts in this period</Text>
        )}
      </ChartCard>

      {pieData.length > 0 ? (
        <ChartCard title="Alerts by Severity">
          <PieChart
            data={pieData}
            width={screenWidth - 40}
            height={220}
            accessor="population"
            backgroundColor="transparent"
            paddingLeft="15"
            absolute
            chartConfig={chartConfig}
          />
        </ChartCard>
      ) : (
        <ChartCard title="Alerts by Severity">
          <Text style={styles.emptyText}>No alerts in this period</Text>
        </ChartCard>
      )}

      <ChartCard title="Most Frequent Alert Types">
        {alerts?.byType?.length > 0 ? (
          alerts.byType.map((item: any) => {
            const maxCount = alerts.byType[0]?.count || 1;

            const width =
              maxCount > 0 ? (Number(item.count) / Number(maxCount)) * 100 : 0;

            return (
              <View key={item.type} style={{ marginBottom: 12 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                  }}
                >
                  <Text style={styles.deviceName}>
                    {item.type.replace(/_/g, ' ')}
                  </Text>

                  <Text style={styles.health}>{item.count}</Text>
                </View>

                <View
                  style={{
                    height: 6,
                    borderRadius: 10,
                    backgroundColor: '#1A2235',
                    marginTop: 5,
                  }}
                >
                  <View
                    style={{
                      width: `${width}%`,
                      height: 6,
                      borderRadius: 10,
                      backgroundColor: COLORS.red,
                    }}
                  />
                </View>
              </View>
            );
          })
        ) : (
          <Text style={styles.emptyText}>No alerts in this period</Text>
        )}
      </ChartCard>

      <ChartCard title="Device Comparison & Battery Health">
        {deviceComparison.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ minWidth: 700 }}>
              {/* Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headerCell, { width: 160 }]}>Device</Text>

                <Text
                  style={[
                    styles.headerCell,
                    { width: 90, textAlign: 'center' },
                  ]}
                >
                  Status
                </Text>

                <Text
                  style={[styles.headerCell, { width: 80, textAlign: 'right' }]}
                >
                  SOC
                </Text>

                <Text
                  style={[styles.headerCell, { width: 90, textAlign: 'right' }]}
                >
                  Voltage
                </Text>

                <Text
                  style={[styles.headerCell, { width: 90, textAlign: 'right' }]}
                >
                  Temp
                </Text>

                <Text
                  style={[
                    styles.headerCell,
                    { width: 140, textAlign: 'right' },
                  ]}
                >
                  Health
                </Text>
              </View>

              {deviceComparison.map((device: any) => {
                const healthScore = Number(device.healthScore || 0);
                const soc = Number(device.soc || 0);
                const voltage = Number(device.voltage || 0);
                const temperature = Number(device.temperature || 0);

                const healthColor =
                  healthScore >= 80
                    ? COLORS.green
                    : healthScore >= 60
                    ? COLORS.yellow
                    : COLORS.red;

                const socColor =
                  soc >= 60
                    ? COLORS.green
                    : soc >= 30
                    ? COLORS.yellow
                    : COLORS.red;

                const tempColor =
                  temperature > 45
                    ? COLORS.red
                    : temperature > 35
                    ? COLORS.yellow
                    : COLORS.text;

                const statusMeta: any = {
                  ONLINE: {
                    bg: 'rgba(0,230,118,0.15)',
                    color: COLORS.green,
                  },
                  OFFLINE: {
                    bg: 'rgba(255,82,82,0.15)',
                    color: COLORS.red,
                  },
                  WARNING: {
                    bg: 'rgba(255,179,0,0.15)',
                    color: COLORS.yellow,
                  },
                };

                const status = statusMeta[device.status] || statusMeta.OFFLINE;

                return (
                  <View key={device.id} style={styles.tableRow}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.cell,
                        {
                          width: 160,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {device.name}
                    </Text>

                    <View
                      style={{
                        width: 90,
                        alignItems: 'center',
                      }}
                    >
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: status.bg,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: status.color,
                            fontSize: 10,
                            fontWeight: '700',
                          }}
                        >
                          {device.status}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.cell,
                        {
                          width: 80,
                          textAlign: 'right',
                          color: socColor,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {soc.toFixed(1)}%
                    </Text>

                    <Text
                      style={[
                        styles.cell,
                        {
                          width: 90,
                          textAlign: 'right',
                        },
                      ]}
                    >
                      {voltage.toFixed(1)}V
                    </Text>

                    <Text
                      style={[
                        styles.cell,
                        {
                          width: 90,
                          textAlign: 'right',
                          color: tempColor,
                        },
                      ]}
                    >
                      {temperature.toFixed(1)}°C
                    </Text>

                    <View
                      style={{
                        width: 140,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                      }}
                    >
                      <View
                        style={{
                          width: 70,
                          height: 6,
                          borderRadius: 10,
                          backgroundColor: '#1A2235',
                          overflow: 'hidden',
                          marginRight: 8,
                        }}
                      >
                        <View
                          style={{
                            width: `${healthScore}%`,
                            height: '100%',
                            backgroundColor: healthColor,
                          }}
                        />
                      </View>

                      <Text
                        style={{
                          color: healthColor,
                          fontWeight: '700',
                          width: 40,
                          textAlign: 'right',
                        }}
                      >
                        {healthScore}%
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          <Text style={styles.emptyText}>No device data available</Text>
        )}
      </ChartCard>

      <ChartCard title="SOC Distribution">
        <BarChart
          data={{
            labels: socBuckets.map(item => item.label),
            datasets: [
              {
                data: barData.length > 0 ? barData : [0],
              },
            ],
          }}
          width={screenWidth - 40}
          height={220}
          yAxisLabel=""
          yAxisSuffix=""
          chartConfig={chartConfig}
          fromZero
          showValuesOnTopOfBars
        />
      </ChartCard>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}
function ChartCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>{title}</Text>
      {children}
    </View>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
  subText,
}: {
  title: string;
  value: string | number;
  icon: string;
  color: string;
  subText?: string;
}) {
  return (
    <View style={styles.statCard}>
      <View
        style={{
          width: 38,
          height: 38,
          borderRadius: 10,
          backgroundColor: `${color}20`,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Icon name={icon} size={18} color={color} />
      </View>

      <Text style={styles.statTitle}>{title}</Text>

      <Text style={styles.statValue}>{value}</Text>

      {subText && (
        <Text
          style={{
            color,
            fontSize: 11,
            marginTop: 4,
          }}
        >
          {subText}
        </Text>
      )}
    </View>
  );
}

const chartConfig = {
  backgroundGradientFrom: '#FFFFFF',
  backgroundGradientTo: '#FFFFFF',

  decimalPlaces: 1,

  color: (opacity = 1) => `rgba(0,200,83,${opacity})`,

  labelColor: (opacity = 1) => `rgba(107,114,128,${opacity})`,

  propsForDots: {
    r: '4',
    strokeWidth: '1',
    stroke: '#00C853',
  },

  propsForBackgroundLines: {
    stroke: '#E5E7EB',
  },

  fillShadowGradient: '#00C853',
  fillShadowGradientOpacity: 0.15,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    padding: 16,
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
  },

  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
  },

  subtitle: {
    color: COLORS.sub,
    marginTop: 4,
    marginBottom: 20,
  },

  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 10,
    marginLeft: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  rangeBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 10,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
  },

  activeRange: {
    backgroundColor: COLORS.green,
  },

  rangeText: {
    color: COLORS.text,
  },

  statCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  statTitle: {
    color: COLORS.sub,
    marginTop: 8,
    fontSize: 12,
  },

  statValue: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },

  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  chartTitle: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },

  tableHeader: {
    flexDirection: 'row',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },

  headerCell: {
    color: COLORS.sub,
    fontSize: 11,
    fontWeight: '700',
  },

  cell: {
    color: COLORS.text,
    fontSize: 12,
  },

  deviceName: {
    color: COLORS.text,
  },

  actionText: {
    color: COLORS.text,
    marginLeft: 5,
    fontSize: 12,
  },

  emptyText: {
    color: COLORS.sub,
    textAlign: 'center',
    paddingVertical: 20,
  },

  rangeContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },

  headerActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    minWidth: 65,
    alignItems: 'center',
  },

  alertRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1A2235',
  },

  deviceCard: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#1A2235',
  },

  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  deviceMeta: {
    color: COLORS.sub,
    marginTop: 5,
    fontSize: 12,
  },

  healthBarBg: {
    height: 8,
    borderRadius: 10,
    backgroundColor: '#1A2235',
    marginTop: 10,
    overflow: 'hidden',
  },

  healthBarFill: {
    height: '100%',
    borderRadius: 10,
  },

  cardGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  deviceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1A2235',
  },

  health: {
    color: '#00E676',
    fontWeight: '700',
  },
});
