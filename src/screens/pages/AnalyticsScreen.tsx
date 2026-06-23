import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native';

import RNPickerSelect from 'react-native-picker-select';

import Icon from 'react-native-vector-icons/Feather';

import { LineChart, PieChart } from 'react-native-chart-kit';

import { AnimatedCircularProgress } from 'react-native-circular-progress';

import { getUserAnalytics } from '../../api/analyticsService';
import { getMyDevices } from '../../api/devices';
import Share from 'react-native-share';
const screenWidth = Dimensions.get('window').width;

const COLORS = {
  bg: '#F5F7FB',
  card: '#FFFFFF',

  green: '#16A34A',
  blue: '#2563EB',
  yellow: '#F59E0B',
  red: '#DC2626',
  purple: '#9333EA',

  text: '#111827',
  sub: '#6B7280',

  border: '#E5E7EB',
};

type Range = '24h' | '7d' | '30d';

export default function AnalyticsScreen() {
  const [range, setRange] = useState<Range>('24h');
  const [devices, setDevices] = useState<any[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const healthColor = (score: number) => {
    if (score >= 80) return COLORS.green;
    if (score >= 60) return COLORS.yellow;
    return COLORS.red;
  };

  const healthLabel = (score: number) => {
    if (score >= 80) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Critical';
  };

  useEffect(() => {
    loadDevices();
  }, []);

  const exportAnalytics = async () => {
    try {
      const csv = `
SOC,${device?.soc}
Temperature,${device?.temperature}
Voltage,${device?.voltage}
Health,${device?.healthScore}
`;

      await Share.open({
        title: 'Battery Report',
        message: csv,
      });
    } catch (err) {
      console.log(err);
    }
  };

  const loadDevices = async () => {
    try {
      const res = await getMyDevices();

      const list = res?.data ?? [];

      setDevices(list);

      if (list.length > 0) {
        setSelectedDeviceId(list[0].deviceId);
      }
    } catch (err) {
      console.log(err);
    }
  };

  const loadAnalytics = useCallback(async () => {
    if (!selectedDeviceId) return;

    try {
      setLoading(true);

      const res = await getUserAnalytics(selectedDeviceId, range);

      setAnalytics(res?.data ?? null);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  }, [selectedDeviceId, range]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  if (!devices.length) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Icon name="battery" size={50} color="#9CA3AF" />

        <Text
          style={{
            marginTop: 12,
            color: '#6B7280',
          }}
        >
          No devices assigned
        </Text>
      </View>
    );
  }

  const device = analytics?.device;
  const trends = analytics?.trends;
  const alerts = analytics?.alerts;
  const monthly = analytics?.monthly;

  const mapTrend = (arr: any[] = []) => ({
    labels: arr.map((x: any) =>
      range === '24h'
        ? new Date(x.recordedAt).getHours().toString()
        : new Date(x.recordedAt).getDate().toString(),
    ),
    datasets: [
      {
        data: arr?.length > 0 ? arr.map((x: any) => Number(x.value)) : [0],
      },
    ],
  });

  const TrendSection = ({ title, data, color, emptyText }: any) => {
    if (!data?.length) {
      return (
        <Section title={title}>
          <Text style={{ color: COLORS.sub }}>{emptyText}</Text>
        </Section>
      );
    }

    return <ChartSection title={title} data={mapTrend(data)} color={color} />;
  };

  return (
    <>
      {loading && (
        <View
          style={{
            paddingVertical: 10,
            alignItems: 'center',
          }}
        >
          <ActivityIndicator size="small" color={COLORS.green} />

          <Text style={styles.loadingText}>Fetching analytics...</Text>
        </View>
      )}

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Battery Analytics</Text>
        </View>

        {/* Device Selector */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            borderWidth: 1,
            borderColor: '#E5E7EB',
            marginTop: 12,
            marginBottom: 16,
            justifyContent: 'center',
          }}
        >
          <RNPickerSelect
            value={selectedDeviceId}
            onValueChange={value => setSelectedDeviceId(value)}
            items={devices.map(d => ({
              label: d.deviceName,
              value: d.deviceId,
            }))}
            style={{
              inputIOS: {
                color: '#111827',
                height: 48,
                paddingHorizontal: 14,
                fontSize: 14,
              },
              inputAndroid: {
                color: '#111827',
                height: 48,
                paddingHorizontal: 14,
                fontSize: 14,
              },
              placeholder: {
                color: '#6B7280',
              },
            }}
          />
        </View>
        {/* Range */}
        <View style={styles.rangeRow}>
          {['24h', '7d', '30d'].map(item => (
            <TouchableOpacity
              key={item}
              style={[
                styles.rangeBtn,
                range === item && {
                  backgroundColor: COLORS.green,
                },
              ]}
              onPress={() => setRange(item as Range)}
            >
              <Text
                style={{
                  color: range === item ? '#000' : COLORS.sub,
                }}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
          <View style={styles.headerButtons}>
            <TouchableOpacity onPress={loadAnalytics}>
              <Icon name="refresh-cw" size={20} color={COLORS.green} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={exportAnalytics}
              style={styles.exportBtn}
            >
              <Icon name="download" size={18} color={COLORS.blue} />
            </TouchableOpacity>
          </View>
        </View>

        {/* KPI */}

        <View style={styles.grid}>
          <KpiCard
            title="Battery Health"
            value={`${device?.healthScore || 0}%`}
            color={healthColor(device?.healthScore || 0)}
            subText={healthLabel(device?.healthScore || 0)}
            icon={
              <Icon
                name="shield"
                size={18}
                color={healthColor(device?.healthScore || 0)}
              />
            }
          />

          <KpiCard
            title="Current SOC"
            value={`${device?.soc || 0}%`}
            color={COLORS.green}
            subText="State of Charge"
            icon={
              <Icon name="battery-charging" size={18} color={COLORS.green} />
            }
          />

          <KpiCard
            title="Temperature"
            value={`${device?.temperature || 0}°C`}
            color={COLORS.yellow}
            subText={
              device?.temperature > 45 ? '⚠ High Temperature' : 'Normal Range'
            }
            icon={<Icon name="thermometer" size={18} color={COLORS.yellow} />}
          />

          <KpiCard
            title="Voltage"
            value={`${device?.voltage || 0}V`}
            color={COLORS.blue}
            subText={device?.status || 'Offline'}
            icon={<Icon name="zap" size={18} color={COLORS.blue} />}
          />
        </View>

        {/* Health Ring */}
        <Section title="Battery Health Score">
          <View style={{ alignItems: 'center' }}>
            <AnimatedCircularProgress
              size={140}
              width={12}
              fill={device?.healthScore || 0}
              tintColor={healthColor(device?.healthScore || 0)}
              backgroundColor="#E5E7EB"
            >
              {() => (
                <Text
                  style={{
                    color: COLORS.text,
                    fontSize: 28,
                    fontWeight: '700',
                  }}
                >
                  {device?.healthScore || 0}
                </Text>
              )}
            </AnimatedCircularProgress>

            <Text
              style={{
                marginTop: 10,
                color: healthColor(device?.healthScore || 0),
              }}
            >
              Health Score
            </Text>
          </View>
        </Section>

        <View style={{ marginTop: 20 }}>
          <HealthRow
            label="SOC Level"
            value={`${device?.soc || 0}%`}
            good={device?.soc >= 40}
          />

          <HealthRow
            label="Temperature"
            value={`${device?.temperature || 0}°C`}
            good={device?.temperature <= 40}
          />

          <HealthRow
            label="Device Status"
            value={device?.status || '-'}
            good={device?.status === 'ONLINE'}
          />

          <HealthRow
            label="Capacity"
            value={`${device?.capacity || 0} kWh`}
            good
          />
        </View>

        <TrendSection
          title="SOC Trend"
          data={trends?.soc}
          color={COLORS.green}
          emptyText="No SOC data available"
        />

        <TrendSection
          title="Temperature Trend"
          data={trends?.temperature}
          color={COLORS.yellow}
          emptyText="No temperature data available"
        />

        <TrendSection
          title="Voltage Trend"
          data={trends?.voltage}
          color={COLORS.blue}
          emptyText="No voltage data available"
        />

        <TrendSection
          title="Current Consumption"
          data={trends?.current}
          color={COLORS.purple}
          emptyText="No current consumption data available"
        />

        {/* ALERT SUMMARY */}

        <Section title={`Alert Summary (${range})`}>
          {(alerts?.critical || 0) +
            (alerts?.warning || 0) +
            (alerts?.info || 0) >
          0 ? (
            <>
              <PieChart
                data={[
                  {
                    name: 'Critical',
                    population: alerts?.critical || 0,
                    color: COLORS.red,
                    legendFontColor: COLORS.text,
                    legendFontSize: 12,
                  },
                  {
                    name: 'Warning',
                    population: alerts?.warning || 0,
                    color: COLORS.yellow,
                    legendFontColor: COLORS.text,
                    legendFontSize: 12,
                  },
                  {
                    name: 'Info',
                    population: alerts?.info || 0,
                    color: COLORS.blue,
                    legendFontColor: COLORS.text,
                    legendFontSize: 12,
                  },
                ]}
                width={screenWidth - 40}
                height={220}
                accessor="population"
                backgroundColor="transparent"
                paddingLeft="40"
                absolute
                chartConfig={{
                  color: () => COLORS.text,
                }}
              />

              <View style={{ marginTop: 10 }}>
                {[
                  {
                    label: 'Critical',
                    value: alerts?.critical || 0,
                    color: COLORS.red,
                  },
                  {
                    label: 'Warning',
                    value: alerts?.warning || 0,
                    color: COLORS.yellow,
                  },
                  {
                    label: 'Info',
                    value: alerts?.info || 0,
                    color: COLORS.blue,
                  },
                ].map(item => (
                  <View
                    key={item.label}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginBottom: 8,
                    }}
                  >
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: item.color,
                        marginRight: 8,
                      }}
                    />

                    <Text
                      style={{
                        color: COLORS.sub,
                        flex: 1,
                      }}
                    >
                      {item.label}
                    </Text>

                    <Text
                      style={{
                        color: COLORS.text,
                        fontWeight: '700',
                      }}
                    >
                      {item.value}
                    </Text>
                  </View>
                ))}

                <View
                  style={{
                    marginTop: 10,
                    paddingTop: 10,
                    borderTopWidth: 1,
                    borderTopColor: '#1c2942',
                  }}
                >
                  <Text
                    style={{
                      color:
                        (alerts?.total || 0) > 0 ? COLORS.yellow : COLORS.green,
                      fontWeight: '600',
                    }}
                  >
                    {(alerts?.total || 0) > 0
                      ? `${alerts?.total} alert(s) in this period`
                      : 'No alerts in this period'}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <Text style={{ color: COLORS.sub }}>No alerts in this period</Text>
          )}
        </Section>

        {/* ALERT TYPES */}

        <Section title="Alert Types">
          {alerts?.byType?.length > 0 ? (
            alerts.byType.map((item: any, index: number) => {
              const maxCount = alerts?.byType?.[0]?.count || 1;

              const pct = Math.round((item.count / maxCount) * 100);

              return (
                <View key={index} style={{ marginBottom: 14 }}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text
                      style={{
                        color: COLORS.sub,
                        flex: 1,
                      }}
                    >
                      {item.type.replace(/_/g, ' ')}
                    </Text>

                    <Text
                      style={{
                        color: COLORS.text,
                        fontWeight: '700',
                      }}
                    >
                      {item.count}
                    </Text>
                  </View>

                  <View
                    style={{
                      height: 8,
                      backgroundColor: '#E5E7EB',
                      borderRadius: 4,
                      marginTop: 6,
                    }}
                  >
                    <View
                      style={{
                        width: `${pct}%`,
                        height: 8,
                        backgroundColor: COLORS.red,
                        borderRadius: 4,
                      }}
                    />
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={{ color: COLORS.sub }}>No alerts in this period</Text>
          )}
        </Section>

        {/* MONTHLY SUMMARY */}

        <Section title="Monthly Summary (Last 30 Days)">
          <View style={styles.summaryGrid}>
            <SummaryCard
              title="Avg SOC"
              value={`${monthly?.avgSoc || 0}%`}
              color={
                (monthly?.avgSoc || 0) >= 60
                  ? COLORS.green
                  : (monthly?.avgSoc || 0) >= 30
                  ? COLORS.yellow
                  : COLORS.red
              }
            />

            <SummaryCard
              title="Avg Temperature"
              value={`${monthly?.avgTemp || 0}°C`}
              color={
                (monthly?.avgTemp || 0) > 45
                  ? COLORS.red
                  : (monthly?.avgTemp || 0) > 35
                  ? COLORS.yellow
                  : COLORS.green
              }
            />

            <SummaryCard
              title="Max Temperature"
              value={`${monthly?.maxTemp || 0}°C`}
              color={(monthly?.maxTemp || 0) > 50 ? COLORS.red : COLORS.yellow}
            />

            <SummaryCard
              title="Avg Voltage"
              value={`${monthly?.avgVoltage || 0}V`}
              color={COLORS.blue}
            />

            <SummaryCard
              title="Total Alerts"
              value={monthly?.alertCount || 0}
              color={
                (monthly?.alertCount || 0) > 0 ? COLORS.yellow : COLORS.green
              }
            />
          </View>

          <View
            style={{
              marginTop: 16,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: COLORS.border,
              borderRadius: 12,
              padding: 14,
            }}
          >
            <Text
              style={{
                color: COLORS.text,
                fontWeight: '700',
              }}
            >
              Battery Health Score
            </Text>

            <Text
              style={{
                color: healthColor(monthly?.healthScore || 0),
                marginTop: 4,
                fontWeight: '600',
              }}
            >
              {monthly?.healthScore || 0} / 100 —{' '}
              {healthLabel(monthly?.healthScore || 0)}
            </Text>

            <Text
              style={{
                color: COLORS.sub,
                marginTop: 4,
                fontSize: 12,
              }}
            >
              Computed from SOC level, temperature stability, and device status.
            </Text>
          </View>
        </Section>
      </ScrollView>
    </>
  );
}

function ChartSection({ title, data, color }: any) {
  return (
    <Section title={title}>
      <LineChart
        data={data}
        width={screenWidth - 40}
        height={220}
        chartConfig={{
          backgroundGradientFrom: '#FFFFFF',
          backgroundGradientTo: '#FFFFFF',
          decimalPlaces: 1,
          color: () => color,
          labelColor: () => '#6B7280',

          propsForBackgroundLines: {
            stroke: '#E5E7EB',
          },

          propsForDots: {
            r: '4',
            strokeWidth: '2',
            stroke: color,
          },
        }}
        bezier
        style={{
          borderRadius: 12,
        }}
      />
    </Section>
  );
}

function KpiCard({ title, value, color, icon, subText }: any) {
  return (
    <View style={styles.card}>
      {icon}

      <Text style={styles.cardTitle}>{title}</Text>

      <Text style={[styles.cardValue, { color }]}>{value}</Text>

      <Text
        style={{
          color: COLORS.sub,
          fontSize: 12,
          marginTop: 4,
        }}
      >
        {subText}
      </Text>
    </View>
  );
}

function Section({ title, children }: any) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function SummaryCard({ title, value, color }: any) {
  return (
    <View
      style={{
        width: '48%',
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
      }}
    >
      <Text
        style={{
          color: COLORS.sub,
          fontSize: 12,
        }}
      >
        {title}
      </Text>

      <Text
        style={{
          color,
          fontSize: 20,
          fontWeight: '700',
        }}
      >
        {value}
      </Text>
    </View>
  );
}

function HealthRow({ label, value, good }: any) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginVertical: 6,
      }}
    >
      <Text style={{ color: COLORS.sub }}>{label}</Text>

      <Text
        style={{
          color: good ? COLORS.green : COLORS.yellow,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerButtons: {
    flexDirection: 'row',
    gap: 12,
  },

  exportBtn: {
    padding: 4,
  },
  title: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
  },
  rangeRow: {
    flexDirection: 'row',
    marginVertical: 16,
  },
  rangeBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  loadingBar: {
    alignItems: 'center',
    marginTop: 10,
  },

  loadingText: {
    color: COLORS.sub,
    fontSize: 12,
  },
  card: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },
  cardTitle: {
    color: COLORS.sub,
    marginTop: 8,
  },
  cardValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 6,
  },
  section: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginTop: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
  },
  sectionTitle: {
    color: COLORS.text,
    fontWeight: '600',
    fontSize: 16,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
