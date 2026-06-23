import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  TextInput,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Feather';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { LineChart, PieChart } from 'react-native-gifted-charts';
import { BarChart } from 'react-native-gifted-charts';
import { getMyDevices } from '../../api/devices';
import {
  getUserPerformanceReport,
  getUserTelemetryReport,
  getUserAlertReport,
  downloadUserCSV,
} from '../../api/reportService';

interface Device {
  deviceId: string;
  deviceName: string;
  id?: string;
}

interface TelemetryRecord {
  soc: number;
  voltage?: number;
  temperature?: number;
  current?: number;
}

interface AlertItem {
  alertType: string;
  message: string;
  severity?: string;
}

interface PerformanceData {
  healthScore: number;
  current?: {
    soc?: number;
    voltage?: number;
    temperature?: number;
  };
}

const PerformanceReport = ({
  data,
  styles,
  healthColor,
  healthLabel,
  fmt,
  StatRow,
}: any) => {
  if (!data) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>No performance data available.</Text>
      </View>
    );
  }

  const score = data.healthScore ?? 0;
  const scoreColor = healthColor(score);

  return (
    <>
      {/* Device Information */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>DEVICE INFORMATION</Text>

        <StatRow label="Device Name" value={data.device?.name ?? '—'} />
        <StatRow label="Device Type" value={data.device?.type ?? '—'} />
        <StatRow label="Status" value={data.device?.status ?? '—'} />
        <StatRow label="Battery Type" value={data.device?.batteryType ?? '—'} />
        <StatRow
          label="Capacity"
          value={fmt(data.device?.capacity)}
          unit=" kWh"
        />
        <StatRow
          label="Registered"
          value={
            data.device?.registeredAt
              ? new Date(data.device.registeredAt).toLocaleDateString()
              : '—'
          }
        />
      </View>

      {/* Health Score */}
      <View style={[styles.card, styles.centerCard]}>
        <Text style={styles.cardTitle}>BATTERY HEALTH SCORE</Text>

        <View
          style={[
            styles.scoreCircle,
            {
              borderColor: scoreColor,
            },
          ]}
        >
          <Text
            style={[
              styles.scoreText,
              {
                color: scoreColor,
              },
            ]}
          >
            {score}
          </Text>

          <Text style={styles.scoreSub}>/100</Text>
        </View>

        <Text
          style={[
            styles.healthLabel,
            {
              color: scoreColor,
            },
          ]}
        >
          {healthLabel(score)}
        </Text>

        <Text style={styles.healthDesc}>Battery health status</Text>
      </View>

      {/* Current Readings */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>CURRENT READINGS</Text>

        <StatRow
          label="State Of Charge"
          value={fmt(data.current?.soc)}
          unit="%"
        />
        <StatRow label="Voltage" value={fmt(data.current?.voltage)} unit=" V" />
        <StatRow
          label="Temperature"
          value={fmt(data.current?.temperature)}
          unit=" °C"
        />
        <StatRow label="Current" value={fmt(data.current?.current)} unit=" A" />
      </View>

      {/* Period Statistics */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>PERIOD STATISTICS</Text>

        <StatRow
          label="Avg SOC"
          value={fmt(data.periodStats?.avgSOC)}
          unit="%"
        />
        <StatRow
          label="Avg Voltage"
          value={fmt(data.periodStats?.avgVoltage)}
          unit=" V"
        />
        <StatRow
          label="Avg Temperature"
          value={fmt(data.periodStats?.avgTemperature)}
          unit=" °C"
        />
        <StatRow
          label="Avg Current"
          value={fmt(data.periodStats?.avgCurrent)}
          unit=" A"
        />
        <StatRow
          label="Max Temperature"
          value={fmt(data.periodStats?.maxTemperature)}
          unit=" °C"
        />
        <StatRow
          label="Min SOC"
          value={fmt(data.periodStats?.minSOC)}
          unit="%"
        />
        <StatRow
          label="Total Readings"
          value={data.periodStats?.totalReadings ?? 0}
        />
      </View>

      {/* Alert Summary */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ALERT SUMMARY</Text>

        <View style={styles.alertSummaryRow}>
          <View style={[styles.alertSummaryBox, { borderColor: '#FF5252' }]}>
            <Text style={[styles.alertSummaryCount, { color: '#FF5252' }]}>
              {data.alertSummary?.critical ?? 0}
            </Text>

            <Text style={styles.alertSummaryText}>Critical</Text>
          </View>

          <View style={[styles.alertSummaryBox, { borderColor: '#FFB300' }]}>
            <Text style={[styles.alertSummaryCount, { color: '#FFB300' }]}>
              {data.alertSummary?.warning ?? 0}
            </Text>

            <Text style={styles.alertSummaryText}>Warning</Text>
          </View>

          <View style={[styles.alertSummaryBox, { borderColor: '#448AFF' }]}>
            <Text style={[styles.alertSummaryCount, { color: '#448AFF' }]}>
              {data.alertSummary?.info ?? 0}
            </Text>

            <Text style={styles.alertSummaryText}>Info</Text>
          </View>
        </View>
      </View>
    </>
  );
};

const TelemetryReport = ({ data, styles }: { data: any; styles: any }) => {
  if (!data || !data.records?.length) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>
          No telemetry data for the selected period.
        </Text>
      </View>
    );
  }

  const records = [...data.records].reverse();

  const socData = records.map((item: any, index: number) => ({
    value: item.soc || 0,
    label: index % 10 === 0 ? `${index}` : '',
  }));

  const voltageData = records.map((item: any, index: number) => ({
    value: item.voltage || 0,
    label: index % 10 === 0 ? `${index}` : '',
  }));

  const tempData = records.map((item: any, index: number) => ({
    value: item.temperature || 0,
    label: index % 10 === 0 ? `${index}` : '',
  }));

  return (
    <>
      {/* SOC Trend */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>STATE OF CHARGE TREND</Text>

        <LineChart
          areaChart
          data={socData}
          color="#00E676"
          startFillColor="#00E676"
          endFillColor="#00E676"
          startOpacity={0.3}
          endOpacity={0.05}
          thickness={3}
          hideDataPoints
          height={180}
        />
      </View>

      {/* Voltage Trend */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>VOLTAGE TREND</Text>

        <LineChart
          areaChart
          data={voltageData}
          color="#448AFF"
          startFillColor="#448AFF"
          endFillColor="#448AFF"
          startOpacity={0.3}
          endOpacity={0.05}
          thickness={3}
          hideDataPoints
          height={180}
        />
      </View>

      {/* Temperature Trend */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>TEMPERATURE TREND</Text>

        <LineChart
          areaChart
          data={tempData}
          color="#FF5252"
          startFillColor="#FF5252"
          endFillColor="#FF5252"
          startOpacity={0.3}
          endOpacity={0.05}
          thickness={3}
          hideDataPoints
          height={180}
        />
      </View>

      {/* Records Table */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          TELEMETRY RECORDS ({records.length})
        </Text>

        {records.slice(0, 50).map((item: any, index: number) => (
          <View key={index} style={styles.telemetryRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.telemetryTime}>
                {new Date(item.time).toLocaleString()}
              </Text>
            </View>

            <View style={styles.telemetryValues}>
              <Text style={styles.socText}>SOC {item.soc ?? '--'}%</Text>

              <Text style={styles.voltageText}>{item.voltage ?? '--'}V</Text>

              <Text style={styles.currentText}>{item.current ?? '--'}A</Text>

              <Text
                style={[
                  styles.tempText,
                  {
                    color: (item.temperature ?? 0) > 45 ? '#FF5252' : '#FFFFFF',
                  },
                ]}
              >
                {item.temperature ?? '--'}°C
              </Text>
            </View>
          </View>
        ))}

        {records.length > 50 && (
          <Text style={styles.recordHint}>
            Showing 50 of {records.length} records. Export CSV for full data.
          </Text>
        )}
      </View>
    </>
  );
};

const AlertsReport = ({
  data,
  styles,
  StatRow,
}: {
  data: any;
  styles: any;
  StatRow: any;
}) => {
  if (!data || !data.alerts?.length) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>No alerts for the selected period.</Text>
      </View>
    );
  }

  const pieData = [
    {
      value: data.summary?.critical ?? 0,
      color: '#FF5252',
      text: `${data.summary?.critical ?? 0}`,
      label: 'Critical',
    },
    {
      value: data.summary?.warning ?? 0,
      color: '#FFB300',
      text: `${data.summary?.warning ?? 0}`,
      label: 'Warning',
    },
    {
      value: data.summary?.info ?? 0,
      color: '#448AFF',
      text: `${data.summary?.info ?? 0}`,
      label: 'Info',
    },
  ].filter(item => item.value > 0);

  return (
    <>
      {/* Alert Breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>ALERT BREAKDOWN</Text>

        {pieData.length > 0 ? (
          <View style={styles.alertBreakdownContainer}>
            {/* Pie Chart */}
            <PieChart
              donut
              radius={65}
              innerRadius={40}
              data={pieData}
              showText={false}
              centerLabelComponent={() => (
                <View style={{ alignItems: 'center' }}>
                  <Text
                    style={{
                      color: '#fff',
                      fontSize: 18,
                      fontWeight: '700',
                    }}
                  >
                    {pieData.reduce((sum, item) => sum + item.value, 0)}
                  </Text>

                  <Text
                    style={{
                      color: '#8899BB',
                      fontSize: 11,
                    }}
                  >
                    Alerts
                  </Text>
                </View>
              )}
            />

            {/* Legend */}
            <View style={styles.alertLegendContainer}>
              {pieData.map((item, index) => (
                <View key={index} style={styles.alertLegendRow}>
                  <View style={styles.alertLegendLeft}>
                    <View
                      style={[
                        styles.alertLegendDot,
                        {
                          backgroundColor: item.color,
                        },
                      ]}
                    />

                    <Text style={styles.alertLegendLabel}>{item.label}</Text>
                  </View>

                  <Text
                    style={[
                      styles.alertLegendValue,
                      {
                        color: item.color,
                      },
                    ]}
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No alerts</Text>
          </View>
        )}
      </View>
      {/* Summary */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>SUMMARY</Text>

        <StatRow label="Total Alerts" value={data.summary?.total ?? 0} />

        <StatRow label="Critical" value={data.summary?.critical ?? 0} />

        <StatRow label="Warning" value={data.summary?.warning ?? 0} />

        <StatRow label="Info" value={data.summary?.info ?? 0} />
      </View>

      {/* Alert Table */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          ALERT LIST ({data.alerts?.length || 0})
        </Text>

        {/* Table Header */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderText, { width: 130 }]}>Date</Text>
              <Text style={[styles.tableHeaderText, { width: 120 }]}>Type</Text>
              <Text style={[styles.tableHeaderText, { width: 100 }]}>
                Severity
              </Text>
              <Text style={[styles.tableHeaderText, { width: 250 }]}>
                Message
              </Text>
              <Text style={[styles.tableHeaderText, { width: 100 }]}>
                Resolved
              </Text>
              <Text style={[styles.tableHeaderText, { width: 130 }]}>
                Acknowledged
              </Text>
            </View>

            {data.alerts.map((alert: any, index: number) => (
              <View key={index} style={styles.tableRow}>
                <Text style={[styles.tableCell, { width: 130 }]}>
                  {new Date(alert.createdAt).toLocaleDateString()}
                </Text>

                <Text style={[styles.tableCell, { width: 120 }]}>
                  {alert.alertType}
                </Text>

                <View style={[styles.tableCellContainer, { width: 100 }]}>
                  <View
                    style={[
                      styles.severityBadge,
                      {
                        backgroundColor:
                          alert.severity === 'critical'
                            ? '#FF525220'
                            : alert.severity === 'warning'
                            ? '#FFB30020'
                            : '#448AFF20',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.severityText,
                        {
                          color:
                            alert.severity === 'critical'
                              ? '#FF5252'
                              : alert.severity === 'warning'
                              ? '#FFB300'
                              : '#448AFF',
                        },
                      ]}
                    >
                      {alert.severity}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.tableCell, { width: 250 }]}
                  numberOfLines={2}
                >
                  {alert.message}
                </Text>

                <View style={[styles.tableCellContainer, { width: 100 }]}>
                  <Icon
                    name={alert.isResolved ? 'check-circle' : 'x-circle'}
                    size={18}
                    color={alert.isResolved ? '#00E676' : '#666'}
                  />
                </View>

                <View style={[styles.tableCellContainer, { width: 130 }]}>
                  <Icon
                    name={alert.isAcknowledged ? 'check-circle' : 'x-circle'}
                    size={18}
                    color={alert.isAcknowledged ? '#448AFF' : '#666'}
                  />
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </>
  );
};

const MonthlyReport = ({
  telemetryData,
  styles,
}: {
  telemetryData: any;
  styles: any;
}) => {
  if (!telemetryData || !telemetryData.records?.length) {
    return (
      <View style={styles.emptyState}>
        <Text style={styles.emptyText}>
          No telemetry data for monthly summary.
        </Text>
      </View>
    );
  }

  const monthlyMap: any = {};

  telemetryData.records.forEach((r: any) => {
    const d = new Date(r.time);

    const month = d.toLocaleString('default', {
      month: 'short',
      year: 'numeric',
    });

    if (!monthlyMap[month]) {
      monthlyMap[month] = {
        month,
        totalSOC: 0,
        totalVoltage: 0,
        totalTemp: 0,
        readings: 0,
      };
    }

    monthlyMap[month].totalSOC += r.soc || 0;
    monthlyMap[month].totalVoltage += r.voltage || 0;
    monthlyMap[month].totalTemp += r.temperature || 0;
    monthlyMap[month].readings += 1;
  });

  const monthly = Object.values(monthlyMap).map((m: any) => ({
    month: m.month,
    avgSOC: +(m.totalSOC / m.readings).toFixed(1),
    avgVoltage: +(m.totalVoltage / m.readings).toFixed(1),
    avgTemp: +(m.totalTemp / m.readings).toFixed(1),
    readings: m.readings,
  }));

  const socChartData = monthly.map((m: any) => ({
    value: m.avgSOC,
    label: m.month.split(' ')[0],
    frontColor: '#00E676',
  }));

  const tempChartData = monthly.map((m: any) => ({
    value: m.avgTemp,
    label: m.month.split(' ')[0],
    frontColor: '#FF5252',
  }));

  return (
    <>
      {/* Monthly Avg SOC */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>MONTHLY AVG SOC (%)</Text>

        <BarChart
          data={socChartData}
          barWidth={28}
          spacing={20}
          roundedTop
          hideRules
          yAxisColor="#2A3655"
          xAxisColor="#2A3655"
          yAxisTextStyle={{ color: '#8899BB' }}
          xAxisLabelTextStyle={{ color: '#8899BB' }}
          noOfSections={5}
          maxValue={100}
        />
      </View>

      {/* Monthly Avg Temperature */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>MONTHLY AVG TEMPERATURE (°C)</Text>

        <BarChart
          data={tempChartData}
          barWidth={28}
          spacing={20}
          roundedTop
          hideRules
          yAxisColor="#2A3655"
          xAxisColor="#2A3655"
          yAxisTextStyle={{ color: '#8899BB' }}
          xAxisLabelTextStyle={{ color: '#8899BB' }}
          noOfSections={5}
        />
      </View>

      {/* Monthly Summary Table */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>MONTHLY SUMMARY TABLE</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            {/* Header */}
            <View style={styles.monthTableHeader}>
              <Text style={[styles.monthCell, { width: 110 }]}>Month</Text>
              <Text style={[styles.monthCell, { width: 100 }]}>Avg SOC</Text>
              <Text style={[styles.monthCell, { width: 110 }]}>
                Avg Voltage
              </Text>
              <Text style={[styles.monthCell, { width: 110 }]}>Avg Temp</Text>
              <Text style={[styles.monthCell, { width: 90 }]}>Readings</Text>
            </View>

            {monthly.map((m: any, index: number) => (
              <View key={index} style={styles.monthTableRow}>
                <Text
                  style={[
                    styles.monthValue,
                    { width: 110, fontWeight: '700', color: '#FFF' },
                  ]}
                >
                  {m.month}
                </Text>

                <Text
                  style={[styles.monthValue, { width: 100, color: '#00E676' }]}
                >
                  {m.avgSOC}
                </Text>

                <Text
                  style={[styles.monthValue, { width: 110, color: '#448AFF' }]}
                >
                  {m.avgVoltage}
                </Text>

                <Text
                  style={[
                    styles.monthValue,
                    {
                      width: 110,
                      color: m.avgTemp > 45 ? '#FF5252' : '#FFF',
                    },
                  ]}
                >
                  {m.avgTemp}
                </Text>

                <Text
                  style={[styles.monthValue, { width: 90, color: '#8899BB' }]}
                >
                  {m.readings}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </>
  );
};

export default function UserReportsScreen() {
  const [deviceId, setDeviceId] = useState('');
  const [loading, setLoading] = useState(false);
  const [devices, setDevices] = useState<Device[]>([]);
  const [performance, setPerformance] = useState<PerformanceData | null>(null);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);
  const [severity, setSeverity] = useState('');
  const [monthlyData, setMonthlyData] = useState<any>(null);

  const today = new Date();

  const [toDate, setToDate] = useState(today);

  const [fromDate, setFromDate] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );

  const [telemetry, setTelemetry] = useState<{
    records: TelemetryRecord[];
  } | null>(null);

  const [alerts, setAlerts] = useState<
    | {
        alerts: AlertItem[];
      }
    | AlertItem[]
    | null
  >(null);

  const [tab, setTab] = useState<
    'performance' | 'telemetry' | 'alerts' | 'monthly'
  >('performance');

  useEffect(() => {
    loadDevices();
  }, []);

  const normalizeResponse = (res: any) => {
    if (!res) return null;

    return res.data ?? res.result ?? res.payload ?? res;
  };

  const loadDevices = async () => {
    try {
      const res = await getMyDevices();
      const list = normalizeResponse(res) ?? [];

      setDevices(list);

      if (list.length > 0) {
        setDeviceId(list[0].deviceId);
      }
    } catch (err) {
      console.log(err);
    }
  };

  const generateReport = useCallback(async () => {
    if (!deviceId || !fromDate || !toDate) return;

    setLoading(true);

    try {
      const filters = {
        deviceId,
        from: fromDate.toISOString().split('T')[0],
        to: toDate.toISOString().split('T')[0],
      };

      switch (tab) {
        case 'performance': {
          const res = await getUserPerformanceReport({
            deviceId,
            from: fromDate.toISOString().split('T')[0],
            to: toDate.toISOString().split('T')[0],
          });

          console.log('Performance API:', JSON.stringify(res, null, 2));

          setPerformance(normalizeResponse(res));
          break;
        }

        case 'telemetry': {
          const res = await getUserTelemetryReport({
            ...filters,
            limit: 200,
          });

          setTelemetry(normalizeResponse(res));
          break;
        }

        case 'alerts': {
          const res = await getUserAlertReport({
            ...filters,
            severity: severity || undefined,
          });

          setAlerts(normalizeResponse(res));
          break;
        }

        case 'monthly': {
          const res = await getUserTelemetryReport({
            ...filters,
            limit: 500,
          });

          setMonthlyData(normalizeResponse(res));
          break;
        }
      }
    } catch (error) {
      console.log('Report Error:', error);
    } finally {
      setLoading(false);
    }
  }, [deviceId, tab, fromDate, toDate, severity]);

  const healthColor = (score: number) => {
    if (score >= 80) return '#00E676';
    if (score >= 60) return '#FFB300';
    return '#FF5252';
  };

  const healthLabel = (score: number) => {
    if (score >= 80) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Critical';
  };

  const fmt = (value: any, decimals = 1) => {
    if (value === null || value === undefined) return '—';
    return Number(value).toFixed(decimals);
  };

  const StatRow = ({
    label,
    value,
    unit = '',
  }: {
    label: string;
    value: any;
    unit?: string;
  }) => (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>

      <Text style={styles.statValue}>
        {value}
        {unit}
      </Text>
    </View>
  );

  useEffect(() => {
    generateReport();
  }, [generateReport]);

  const exportReport = async () => {
    try {
      const exportType =
        tab === 'performance'
          ? 'performance'
          : tab === 'telemetry'
          ? 'telemetry'
          : 'alerts';

      const csvData = await downloadUserCSV(exportType, {
        deviceId,
        from: fromDate.toISOString().split('T')[0],
        to: toDate.toISOString().split('T')[0],
        severity: severity || undefined,
      });

      const filePath = `${RNFS.DownloadDirectoryPath}/battery_report.csv`;

      await RNFS.writeFile(filePath, csvData, 'utf8');

      await Share.open({
        title: 'Battery Report',
        url: `file://${filePath}`,
        type: 'text/csv',
      });
    } catch (error) {
      console.log('EXPORT ERROR =>', error);
    }
  };
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 50 }}
    >
      <Text style={styles.title}>Battery Reports</Text>

      <View style={styles.pickerContainer}>
        <Text style={styles.pickerLabel}>Select Device</Text>
        <View style={styles.pickerBox}>
          <Picker
            selectedValue={deviceId}
            onValueChange={value => setDeviceId(value)}
            style={styles.picker}
          >
            {devices.length === 0 && (
              <Picker.Item label="No devices found" value="" />
            )}
            {devices.map((device: Device) => (
              <Picker.Item
                key={device.deviceId || device.id}
                label={device.deviceName || device.deviceId || device.id || ''}
                value={device.deviceId || device.id || ''}
              />
            ))}
          </Picker>
        </View>
      </View>

      {/* Filters Card */}
      <View style={styles.filterCard}>
        {/* From Date */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>FROM</Text>

          <TouchableOpacity
            style={styles.filterInput}
            onPress={() => setShowFromPicker(true)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="calendar" size={18} color="#448AFF" />
              <Text style={{ color: '#111827', marginLeft: 10 }}>
                {fromDate
                  ? fromDate.toISOString().split('T')[0]
                  : 'Select date'}
              </Text>
            </View>
          </TouchableOpacity>

          {showFromPicker && (
            <DateTimePicker
              value={fromDate || new Date()}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowFromPicker(false);

                if (selectedDate) {
                  setFromDate(selectedDate);
                }
              }}
            />
          )}
        </View>

        {/* To Date */}
        <View style={styles.filterGroup}>
          <Text style={styles.filterLabel}>TO</Text>

          <TouchableOpacity
            style={styles.filterInput}
            onPress={() => setShowToPicker(true)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="calendar" size={18} color="#448AFF" />
              <Text style={{ color: '#111827', marginLeft: 10 }}>
                {toDate ? toDate.toISOString().split('T')[0] : 'Select date'}
              </Text>
            </View>
          </TouchableOpacity>

          {showToPicker && (
            <DateTimePicker
              value={toDate || new Date()}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowToPicker(false);

                if (selectedDate) {
                  setToDate(selectedDate);
                }
              }}
            />
          )}
        </View>

        {/* Severity only for Alerts */}
        {tab === 'alerts' && (
          <View style={styles.filterGroup}>
            <Text style={styles.filterLabel}>SEVERITY</Text>

            <View style={styles.pickerBox}>
              <Picker
                selectedValue={severity}
                onValueChange={value => setSeverity(value)}
                style={styles.picker}
              >
                <Picker.Item label="All Severities" value="" />
                <Picker.Item label="Critical" value="CRITICAL" />
                <Picker.Item label="Warning" value="WARNING" />
                <Picker.Item label="Info" value="INFO" />
              </Picker>
            </View>
          </View>
        )}

        {/* Generate Button */}
        <TouchableOpacity
          style={styles.generateBtn}
          onPress={generateReport}
          disabled={loading || !deviceId}
        >
          <Text style={styles.generateBtnText}>Generate Report</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, tab === 'performance' && styles.activeTab]}
          onPress={() => setTab('performance')}
        >
          <Icon name="activity" size={16} color="#333" />
          <Text
            style={[styles.tabText, tab === 'performance' && { color: '#FFF' }]}
          >
            Performance
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, tab === 'telemetry' && styles.activeTab]}
          onPress={() => setTab('telemetry')}
        >
          <Icon name="battery-charging" size={16} color="#333" />
          <Text style={styles.tabText}>Telemetry</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, tab === 'alerts' && styles.activeTab]}
          onPress={() => setTab('alerts')}
        >
          <Icon name="alert-triangle" size={16} color="#333" />
          <Text style={styles.tabText}>Alerts</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, tab === 'monthly' && styles.activeTab]}
          onPress={() => setTab('monthly')}
        >
          <Icon name="calendar" size={16} color="#333" />

          <Text style={styles.tabText}>Monthly</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={generateReport}
          disabled={loading}
        >
          <Icon name="refresh-cw" size={16} color="#fff" />
          <Text style={styles.exportText}>
            {loading ? 'Loading...' : 'Refresh'}
          </Text>
        </TouchableOpacity>

        {tab !== 'monthly' && (
          <TouchableOpacity style={styles.exportBtn} onPress={exportReport}>
            <Icon name="download" size={16} color="#fff" />
            <Text style={styles.exportText}>Export CSV</Text>
          </TouchableOpacity>
        )}
      </View>
      {loading && (
        <ActivityIndicator
          size="large"
          color="#448AFF"
          style={{ marginTop: 30 }}
        />
      )}

      {/* PERFORMANCE */}
      {!loading && tab === 'performance' && (
        <PerformanceReport
          data={performance}
          styles={styles}
          healthColor={healthColor}
          healthLabel={healthLabel}
          fmt={fmt}
          StatRow={StatRow}
        />
      )}

      {!loading && tab === 'telemetry' && (
        <TelemetryReport data={telemetry} styles={styles} />
      )}
      {!loading && tab === 'telemetry' && !telemetry && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No telemetry data available.</Text>
        </View>
      )}

      {!loading && tab === 'alerts' && alerts && (
        <AlertsReport
          data={
            Array.isArray(alerts)
              ? {
                  alerts,
                  summary: {
                    total: alerts.length,
                    critical: alerts.filter(a => a.severity === 'critical')
                      .length,
                    warning: alerts.filter(a => a.severity === 'warning')
                      .length,
                    info: alerts.filter(a => a.severity === 'info').length,
                  },
                }
              : alerts
          }
          styles={styles}
          StatRow={StatRow}
        />
      )}
      {!loading &&
        tab === 'alerts' &&
        !(
          alerts &&
          (Array.isArray(alerts)
            ? alerts.length > 0
            : alerts.alerts?.length > 0)
        ) && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No alert records available.</Text>
          </View>
        )}

      {!loading && tab === 'monthly' && (
        <MonthlyReport telemetryData={monthlyData} styles={styles} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  filterCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  filterGroup: {
    marginBottom: 12,
  },

  filterLabel: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },

  filterInput: {
    backgroundColor: '#F9FAFB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    paddingHorizontal: 12,
    height: 48,
    justifyContent: 'center',
  },

  generateBtn: {
    backgroundColor: '#00E676',
    height: 45,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },

  generateBtnText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 14,
  },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: 10,
    flex: 1,
    marginRight: 8,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 10,
    flex: 1,
  },

  exportText: {
    color: '#fff',
    marginLeft: 6,
    fontWeight: '600',
  },
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
    padding: 16,
  },

  title: {
    color: '#111827',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 20,
  },

  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  tab: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    width: '48%',
    marginBottom: 10,
  },

  activeTab: {
    backgroundColor: '#2563EB',
  },

  tabText: {
    color: '#111827',
    marginTop: 4,
    fontSize: 12,
    fontWeight: '600',
  },
  pickerContainer: {
    marginBottom: 20,
  },

  pickerLabel: {
    color: '#8899BB',
    marginBottom: 8,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  pickerBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  picker: {
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },

  cardTitle: {
    color: '#6B7280',
    marginBottom: 12,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },

  score: {
    fontSize: 42,
    fontWeight: '700',
    textAlign: 'center',
  },

  alertCard: {
    backgroundColor: '#0C1426',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },

  alertType: {
    color: '#FF5252',
    fontWeight: '700',
  },

  alertMsg: {
    color: '#fff',
    marginTop: 4,
  },

  emptyState: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },

  emptyText: {
    color: '#6B7280',
  },

  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },

  statLabel: {
    color: '#6B7280',
    fontSize: 14,
  },

  statValue: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '700',
  },

  centerCard: {
    alignItems: 'center',
  },

  scoreCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 15,
  },

  scoreText: {
    fontSize: 34,
    fontWeight: '700',
  },

  scoreSub: {
    color: '#8899BB',
    fontSize: 12,
  },

  healthLabel: {
    fontSize: 18,
    fontWeight: '700',
  },

  healthDesc: {
    color: '#8899BB',
    marginTop: 5,
  },

  alertSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },

  alertSummaryBox: {
    flex: 1,
    marginHorizontal: 4,
    borderWidth: 1,
    borderRadius: 10,
    padding: 15,
    alignItems: 'center',
  },

  alertSummaryCount: {
    fontSize: 28,
    fontWeight: '700',
  },

  alertSummaryText: {
    color: '#8899BB',
    marginTop: 5,
  },

  telemetryRow: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 12,
  },

  telemetryTime: {
    color: '#6B7280',
    fontSize: 11,
    marginBottom: 8,
  },

  telemetryValues: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  socText: {
    color: '#10B981',
    fontWeight: '700',
  },

  voltageText: {
    color: '#2563EB',
    fontWeight: '600',
  },

  currentText: {
    color: '#F59E0B',
    fontWeight: '600',
  },

  tempText: {
    color: '#111827',
    fontWeight: '600',
  },

  recordHint: {
    color: '#8899BB',
    textAlign: 'center',
    marginTop: 15,
    fontSize: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    paddingBottom: 10,
    marginBottom: 5,
  },

  tableHeaderText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '700',
  },

  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 12,
    alignItems: 'center',
  },

  tableCell: {
    color: '#111827',
    fontSize: 12,
  },

  tableCellContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },

  severityText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  alertBreakdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  alertLegendContainer: {
    flex: 1,
    marginLeft: 20,
  },

  alertLegendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },

  alertLegendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  alertLegendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },

  alertLegendLabel: {
    color: '#8899BB',
    fontSize: 13,
  },

  alertLegendValue: {
    fontSize: 14,
    fontWeight: '700',
  },

  monthTableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
    paddingBottom: 10,
    marginBottom: 5,
  },

  monthTableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    paddingVertical: 12,
  },

  monthCell: {
    color: '#6B7280',
    fontWeight: '700',
    fontSize: 12,
  },

  monthValue: {
    color: '#111827',
    fontSize: 13,
  },
});
