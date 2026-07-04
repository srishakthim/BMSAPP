import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Modal,
  RefreshControl,
  Dimensions,
  Animated,
  Easing,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Ionicons from 'react-native-vector-icons/Ionicons';
import EventSource from 'react-native-sse';

import { PieChart, LineChart } from 'react-native-gifted-charts';
import api from '../../../api/client';
import { API_URLS } from '../../../api/config';

// ─── Constants ────────────────────────────────────────────────────────────

const COLORS = {
  // Backgrounds
  background: '#F5F7FB',
  card: '#FFFFFF',
  card2: '#F8FAFC',

  // Borders
  border: '#E2E8F0',
  divider: '#CBD5E1',

  // Text
  text: '#0F172A',
  subText: '#64748B',

  // Primary Colors
  blue: '#2563EB',
  green: '#16A34A',
  yellow: '#F59E0B',
  red: '#DC2626',
  purple: '#9333EA',
  orange: '#EA580C',

  // Neutral
  dim: '#94A3B8',
};

const SCREEN_WIDTH = Dimensions.get('window').width;
const REFRESH_OPTIONS = [5, 10, 30, 60];
const PAGE_SIZE = 8;

const STATUS_COLOR: Record<string, string> = {
  ONLINE: COLORS.green,
  OFFLINE: COLORS.subText,
  WARNING: COLORS.yellow,
  CRITICAL: COLORS.red,
  MAINTENANCE: COLORS.orange,
};

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: COLORS.red,
  WARNING: COLORS.yellow,
  INFO: COLORS.blue,
};

// ─── Types ──────────────────────────────────────────────────────────────

interface DeviceRow {
  id: string;
  name: string;
  type: string;
  status: string;
  soc: number;
  voltage: number;
  temperature: number;
  current: number;
  capacity: number;
  healthScore: number;
  batteryType: string | null;
  assignedTo: string | null;
  activeAlerts: number;
  lastSeen: string | null;
}

interface FleetSummary {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  warningDevices: number;
  criticalAlerts: number;
  warningAlerts: number;
  totalActiveAlerts: number;
  avgSOC: number;
  avgTemperature: number;
  avgVoltage: number;
  fleetHealthScore: number;
}

interface AlertItem {
  id: string;
  alertType: string;
  severity: string;
  message: string;
  isResolved: boolean;
  isAcknowledged: boolean;
  createdAt: string;
  device?: { deviceName: string };
}

interface TelemetryPoint {
  recordedAt: string;
  soc: number;
  voltage: number;
  current: number;
  temperature: number;
}

interface StreamEntry {
  id: number;
  time: string;
  label: string;
  value: string;
  color: string;
}

// ─── Helpers ────────────────────────────────────────────────────────────

function timeAgo(date: string | null) {
  if (!date) return 'Never';
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 10) return 'Just now';
  if (diff < 60) return `${Math.round(diff)}s ago`;
  if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
  return `${Math.round(diff / 3600)}h ago`;
}

function signalLabel(date: string | null) {
  if (!date) return { label: 'No Signal', color: COLORS.subText };
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 30) return { label: 'Excellent', color: COLORS.green };
  if (diff < 120) return { label: 'Good', color: COLORS.blue };
  if (diff < 600) return { label: 'Fair', color: COLORS.yellow };
  return { label: 'Poor', color: COLORS.red };
}

function healthColor(score: number) {
  if (score >= 80) return COLORS.green;
  if (score >= 60) return COLORS.yellow;
  return COLORS.red;
}

function formatTime(date: string) {
  const d = new Date(date);
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes(),
  ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function safeToFixed(value: unknown, decimals = 1) {
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num.toFixed(decimals) : 'N/A';
}

function safeSlice(value: string | null | undefined, length: number) {
  return value ? value.slice(0, length) : '';
}

function formatNumeric(value: unknown, suffix: string) {
  const numeric = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(numeric) ? `${numeric.toFixed(1)}${suffix}` : 'N/A';
}

// ─── Small reusable pieces ──────────────────────────────────────────────

const KpiCard = ({
  title,
  value,
  color,
  icon,
  subTitle,
}: {
  title: string;
  value: string | number;
  color: string;
  icon: string;
  subTitle?: string;
}) => (
  <View style={styles.kpiCard}>
    <View style={[styles.kpiIcon, { backgroundColor: `${color}22` }]}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <View style={{ flex: 1 }}>
      <Text style={styles.kpiLabel} numberOfLines={1}>
        {title}
      </Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
      {!!subTitle && (
        <Text style={styles.kpiSub} numberOfLines={1}>
          {subTitle}
        </Text>
      )}
    </View>
  </View>
);

const Pulse = ({ color }: { color: string }) => {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 2.4,
          duration: 1400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 1400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <View style={styles.pulseWrap}>
      <Animated.View
        style={[
          styles.pulseRing,
          { backgroundColor: color, opacity, transform: [{ scale }] },
        ]}
      />
      <View style={[styles.pulseDot, { backgroundColor: color }]} />
    </View>
  );
};

const StatusPill = ({ status }: { status: string }) => (
  <View
    style={[
      styles.statusPill,
      { backgroundColor: `${STATUS_COLOR[status] ?? COLORS.subText}20` },
    ]}
  >
    <View
      style={[
        styles.statusDot,
        { backgroundColor: STATUS_COLOR[status] ?? COLORS.subText },
      ]}
    />
    <Text
      style={[
        styles.statusPillText,
        { color: STATUS_COLOR[status] ?? COLORS.subText },
      ]}
    >
      {status}
    </Text>
  </View>
);

const SectionHeader = ({
  icon,
  iconColor,
  title,
  badge,
  badgeColor,
}: {
  icon: string;
  iconColor: string;
  title: string;
  badge?: string | number;
  badgeColor?: string;
}) => (
  <View style={styles.sectionHeader}>
    <Ionicons name={icon} size={15} color={iconColor} />
    <Text style={styles.sectionHeaderText}>{title}</Text>
    {badge !== undefined && (
      <View
        style={[
          styles.sectionBadge,
          { backgroundColor: `${badgeColor ?? COLORS.blue}25` },
        ]}
      >
        <Text
          style={[
            styles.sectionBadgeText,
            { color: badgeColor ?? COLORS.blue },
          ]}
        >
          {badge}
        </Text>
      </View>
    )}
  </View>
);

// ─── Main Screen ────────────────────────────────────────────────────────

export default function AdminMonitorScreen() {
  const [fleet, setFleet] = useState<FleetSummary | null>(null);
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<DeviceRow | null>(null);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>(
    [],
  );
  const [streamLog, setStreamLog] = useState<StreamEntry[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshRate, setRefreshRate] = useState(10);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [detailVisible, setDetailVisible] = useState(false);

  const streamRef = useRef<EventSource | null>(null);
  const streamId = useRef(0);

  // ── Data fetching ────────────────────────────────────────────────────

  const fetchAll = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);

    try {
      const [fleetRes, devicesRes, alertsRes] = await Promise.allSettled([
        api.get('/reports/fleet'),
        api.get('/reports/devices'),
        api.get('/alerts/recent?limit=25'),
      ]);

      console.log('Fleet Response:', fleetRes);
      console.log('Devices Response:', devicesRes);
      console.log('Alerts Response:', alertsRes);

      if (fleetRes.status === 'fulfilled') {
        setFleet(fleetRes.value.data.data);
      }

      if (devicesRes.status === 'fulfilled') {
        setDevices(devicesRes.value.data.data);
      }

      if (alertsRes.status === 'fulfilled') {
        setAlerts(alertsRes.value.data.data);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLastRefresh(new Date());
    }
  }, []);

  const fetchDeviceTelemetry = useCallback(async (deviceId: string) => {
    try {
      const res = await api.get(`/telemetry/${deviceId}/history?limit=30`);
      const telemetryData = res?.data;
      const records = Array.isArray(telemetryData)
        ? telemetryData.slice().reverse()
        : [];
      setTelemetryHistory(records);
    } catch {
      setTelemetryHistory([]);
    }
  }, []);

  // ── SSE telemetry stream ─────────────────────────────────────────────

  useEffect(() => {
    let es: EventSource | null = null;
    try {
      es = new EventSource(`${API_URLS.BASE_URL}/live-stream/stream`);
      streamRef.current = es;

      es.addEventListener('message', e => {
        try {
          const d = JSON.parse(e.data ?? '{}');
          const metrics = [
            {
              label: 'SOC',
              value: `${safeToFixed(d.soc, 1)}%`,
              color: COLORS.green,
            },
            {
              label: 'Temp',
              value: `${safeToFixed(d.temperature, 1)}°C`,
              color: COLORS.red,
            },
            {
              label: 'Voltage',
              value: `${safeToFixed(d.voltage, 1)}V`,
              color: COLORS.blue,
            },
            {
              label: 'Current',
              value: `${safeToFixed(d.current, 1)}A`,
              color: COLORS.yellow,
            },
          ];
          const pick = metrics[Math.floor(Math.random() * metrics.length)];
          const entry: StreamEntry = {
            id: ++streamId.current,
            time: formatTime(new Date().toISOString()),
            label: pick.label,
            value: pick.value,
            color: pick.color,
          };
          setStreamLog(prev => [entry, ...prev.slice(0, 49)]);
        } catch {
          // ignore parse errors
        }
      });

      es.addEventListener('error', () => {
        // SSE may be unavailable on this platform / network, ignore
      });
    } catch {
      // EventSource may require a polyfill on React Native
    }

    return () => {
      es?.close();
    };
  }, []);

  // ── Initial load + auto-refresh ──────────────────────────────────────

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  useEffect(() => {
    const id = setInterval(() => fetchAll(), refreshRate * 1000);
    return () => clearInterval(id);
  }, [refreshRate, fetchAll]);

  // ── Device selection ─────────────────────────────────────────────────

  const handleSelectDevice = (d: DeviceRow) => {
    setSelectedDevice(d);
    setDetailVisible(true);
    fetchDeviceTelemetry(d.id);
  };

  const closeDetail = () => {
    setDetailVisible(false);
    setSelectedDevice(null);
    setTelemetryHistory([]);
  };

  // ── Sort handling ────────────────────────────────────────────────────

  const sortHandle = (field: string) => {
    if (sortBy === field) setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(field);
      setSortDir('asc');
    }
    setPage(1);
  };

  // ── Filtering / sorting / pagination ─────────────────────────────────

  const filtered = useMemo(() => {
    const q = search.toLowerCase();

    return (devices || [])
      .filter(d => {
        const name = d?.name ?? '';
        const type = d?.type ?? '';

        const matchSearch =
          !q ||
          name.toLowerCase().includes(q) ||
          type.toLowerCase().includes(q);

        const matchStatus =
          statusFilter === 'ALL' || d?.status === statusFilter;

        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;

        switch (sortBy) {
          case 'name':
            return (a?.name ?? '').localeCompare(b?.name ?? '') * dir;

          case 'status':
            return (a?.status ?? '').localeCompare(b?.status ?? '') * dir;

          case 'soc':
            return ((a?.soc ?? 0) - (b?.soc ?? 0)) * dir;

          case 'temperature':
            return ((a?.temperature ?? 0) - (b?.temperature ?? 0)) * dir;

          case 'voltage':
            return ((a?.voltage ?? 0) - (b?.voltage ?? 0)) * dir;

          case 'healthScore':
            return ((a?.healthScore ?? 0) - (b?.healthScore ?? 0)) * dir;

          default:
            return 0;
        }
      });
  }, [devices, search, statusFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const criticalDevices = useMemo(
    () =>
      devices
        .filter(
          d =>
            d.status === 'WARNING' ||
            d.status === 'OFFLINE' ||
            d.healthScore < 60 ||
            d.temperature > 45 ||
            d.soc < 15,
        )
        .sort((a, b) => a.healthScore - b.healthScore)
        .slice(0, 8),
    [devices],
  );

  const statusDist = useMemo(
    () =>
      [
        {
          name: 'Online',
          value: fleet?.onlineDevices ?? 0,
          color: COLORS.green,
        },
        {
          name: 'Offline',
          value: fleet?.offlineDevices ?? 0,
          color: COLORS.subText,
        },
        {
          name: 'Warning',
          value: fleet?.warningDevices ?? 0,
          color: COLORS.yellow,
        },
      ].filter(d => d.value > 0),
    [fleet],
  );

  const chartData = useMemo(
    () =>
      telemetryHistory.map(r => ({
        t: formatTime(r.recordedAt),
        soc: r.soc,
        temp: r.temperature,
        volt: r.voltage,
        curr: r.current,
      })),
    [telemetryHistory],
  );

  // ── Loading state ────────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.blue} />
        <Text style={styles.loadingText}>Initializing Live Monitor…</Text>
      </SafeAreaView>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchAll(true)}
            tintColor={COLORS.blue}
          />
        }
      >
        {/* ── Header ── */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Pulse color={COLORS.green} />
            <View>
              <Text style={styles.headerTitle}>Live Monitor</Text>
              <Text style={styles.headerSub}>
                Updated {lastRefresh.toLocaleTimeString()} · {refreshRate}s
                refresh
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.refreshBtn}
            onPress={() => fetchAll(true)}
            disabled={refreshing}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={COLORS.text} />
            ) : (
              <Ionicons name="refresh" size={16} color={COLORS.text} />
            )}
          </TouchableOpacity>
        </View>

        {/* ── Refresh rate selector ── */}
        <View style={styles.refreshRateRow}>
          {REFRESH_OPTIONS.map(r => (
            <TouchableOpacity
              key={r}
              onPress={() => setRefreshRate(r)}
              style={[
                styles.refreshRateChip,
                refreshRate === r && { backgroundColor: COLORS.blue },
              ]}
            >
              <Text
                style={[
                  styles.refreshRateChipText,
                  refreshRate === r && { color: '#fff' },
                ]}
              >
                {r}s
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Fleet KPI Cards ── */}
        <View style={styles.kpiGrid}>
          <KpiCard
            title="Total Devices"
            value={fleet?.totalDevices ?? 0}
            icon="battery-charging"
            color={COLORS.blue}
            subTitle={`${fleet?.fleetHealthScore ?? 0}% fleet health`}
          />
          <KpiCard
            title="Online"
            value={fleet?.onlineDevices ?? 0}
            icon="wifi"
            color={COLORS.green}
            subTitle="Active now"
          />
          <KpiCard
            title="Offline"
            value={fleet?.offlineDevices ?? 0}
            icon="cloud-offline"
            color={COLORS.subText}
            subTitle={`${fleet?.warningDevices ?? 0} in warning`}
          />
          <KpiCard
            title="Critical Alerts"
            value={fleet?.criticalAlerts ?? 0}
            icon="alert-circle"
            color={COLORS.red}
            subTitle={`${fleet?.totalActiveAlerts ?? 0} total active`}
          />
        </View>

        {/* ── Secondary KPI strip ── */}
        <View style={styles.secondaryStrip}>
          {[
            {
              label: 'Avg SOC',
              value: `${fleet?.avgSOC ?? 0}%`,
              color: COLORS.green,
            },
            {
              label: 'Avg Temp',
              value: `${fleet?.avgTemperature ?? 0}°C`,
              color: COLORS.red,
            },
            {
              label: 'Avg Voltage',
              value: `${fleet?.avgVoltage ?? 0}V`,
              color: COLORS.blue,
            },
          ].map(({ label, value, color }) => (
            <View key={label} style={styles.secondaryItem}>
              <Text style={styles.secondaryLabel}>{label}</Text>
              <Text style={[styles.secondaryValue, { color }]}>{value}</Text>
            </View>
          ))}
        </View>

        {/* ========================= DEVICE MONITOR ========================= */}

        <View style={styles.card}>
          <View style={styles.deviceHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons
                name="hardware-chip-outline"
                size={18}
                color={COLORS.blue}
              />

              <Text style={styles.sectionTitle}>Device Monitor</Text>

              <View style={styles.countBadge}>
                <Text style={styles.countText}>{filtered.length} devices</Text>
              </View>
            </View>
          </View>

          {/* SEARCH */}

          <View style={styles.searchBox}>
            <Ionicons name="search" size={15} color={COLORS.subText} />

            <TextInput
              placeholder="Search device..."
              placeholderTextColor={COLORS.subText}
              value={search}
              onChangeText={t => {
                setSearch(t);
                setPage(1);
              }}
              style={styles.searchInput}
            />

            {!!search && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close" size={16} color={COLORS.subText} />
              </TouchableOpacity>
            )}
          </View>

          {/* STATUS FILTER */}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 12 }}
          >
            {['ALL', 'ONLINE', 'OFFLINE', 'WARNING'].map(item => (
              <TouchableOpacity
                key={item}
                onPress={() => {
                  setStatusFilter(item);
                  setPage(1);
                }}
                style={[
                  styles.filterChip,
                  statusFilter === item && {
                    backgroundColor: COLORS.blue,
                  },
                ]}
              >
                <Text
                  style={{
                    color: statusFilter === item ? '#fff' : COLORS.subText,
                    fontWeight: '600',
                    fontSize: 12,
                  }}
                >
                  {item === 'ALL' ? 'All Status' : item}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* SORT */}

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginTop: 10 }}
          >
            {[
              { key: 'name', label: 'Device' },
              { key: 'status', label: 'Status' },
              { key: 'soc', label: 'SOC' },
              { key: 'voltage', label: 'Voltage' },
              { key: 'temperature', label: 'Temp' },
              { key: 'healthScore', label: 'Health' },
              { key: 'current', label: 'Current' },
              { key: 'lastSeen', label: 'Last Seen' },
              { key: 'signal', label: 'Signal' },
            ].map(item => (
              <TouchableOpacity
                key={item.key}
                onPress={() => sortHandle(item.key)}
                style={styles.sortChip}
              >
                <Text
                  style={{
                    color: sortBy === item.key ? COLORS.blue : COLORS.subText,
                    fontSize: 12,
                  }}
                >
                  {item.label}
                </Text>

                {sortBy === item.key && (
                  <Ionicons
                    name={sortDir === 'asc' ? 'chevron-up' : 'chevron-down'}
                    size={12}
                    color={COLORS.blue}
                  />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* DEVICE LIST */}

          {paged.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>No devices match the filter</Text>
            </View>
          ) : (
            paged.map(d => {
              const sig = signalLabel(d.lastSeen);

              const isSelected = selectedDevice?.id === d.id;

              return (
                <TouchableOpacity
                  key={d.id}
                  onPress={() => handleSelectDevice(d)}
                  style={[
                    styles.deviceCard,
                    isSelected && {
                      borderColor: COLORS.blue,
                      backgroundColor: '#EFF6FF',
                    },
                  ]}
                >
                  {/* TOP */}

                  <View style={styles.deviceTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.deviceName}>
                        {d.name ?? 'Unknown Device'}
                      </Text>

                      <Text style={styles.deviceType}>
                        {d.type ?? 'Unknown Type'}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: STATUS_COLOR[d.status] + '20',
                        },
                      ]}
                    >
                      <View
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: 5,
                          backgroundColor: STATUS_COLOR[d.status],
                          marginRight: 5,
                        }}
                      />

                      <Text
                        style={{
                          color: STATUS_COLOR[d.status],
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {d.status}
                      </Text>
                    </View>
                  </View>

                  {/* SOC */}

                  <View style={styles.progressRow}>
                    <View style={styles.progressTrack}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Number.isFinite(d.soc) ? d.soc : 0}%`,
                            backgroundColor:
                              Number(d.soc) < 20
                                ? COLORS.red
                                : Number(d.soc) < 40
                                ? COLORS.yellow
                                : COLORS.green,
                          },
                        ]}
                      />
                    </View>

                    <Text
                      style={{
                        color:
                          Number(d.soc) < 20
                            ? COLORS.red
                            : Number(d.soc) < 40
                            ? COLORS.yellow
                            : COLORS.green,
                        fontWeight: '700',
                        marginLeft: 8,
                      }}
                    >
                      {Number.isFinite(d.soc) ? d.soc : 0}%
                    </Text>
                  </View>

                  {/* METRICS */}

                  <View style={styles.metricGrid}>
                    <View style={styles.metricItem}>
                      <Ionicons name="flash" color={COLORS.blue} size={14} />
                      <Text style={styles.metricValue}>
                        {safeToFixed(d.voltage, 1)}V
                      </Text>
                    </View>

                    <View style={styles.metricItem}>
                      <Ionicons
                        name="thermometer"
                        size={14}
                        color={
                          Number(d.temperature) > 45
                            ? COLORS.red
                            : COLORS.orange
                        }
                      />
                      <Text style={styles.metricValue}>
                        {safeToFixed(d.temperature, 1)}°C
                      </Text>
                    </View>

                    <View style={styles.metricItem}>
                      <Ionicons name="pulse" size={14} color={COLORS.yellow} />
                      <Text style={styles.metricValue}>
                        {safeToFixed(d.current, 1)}A
                      </Text>
                    </View>

                    <View style={styles.metricItem}>
                      <Ionicons
                        name="heart"
                        size={14}
                        color={healthColor(d.healthScore)}
                      />
                      <Text
                        style={{
                          color: healthColor(d.healthScore),
                          fontWeight: '700',
                        }}
                      >
                        {d.healthScore}/100
                      </Text>
                    </View>
                  </View>

                  {/* FOOTER */}

                  <View style={styles.deviceFooter}>
                    <Text style={styles.footerText}>
                      Last Seen : {timeAgo(d.lastSeen)}
                    </Text>

                    <Text
                      style={{
                        color: sig.color,
                        fontWeight: '700',
                      }}
                    >
                      {sig.label}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}

          {/* PAGINATION */}

          {totalPages > 1 && (
            <View style={styles.paginationRow}>
              <Text style={styles.paginationText}>
                {(page - 1) * PAGE_SIZE + 1} -
                {Math.min(page * PAGE_SIZE, filtered.length)} of{' '}
                {filtered.length}
              </Text>

              <View style={{ flexDirection: 'row' }}>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setPage(p)}
                    style={[
                      styles.pageButton,
                      p === page && {
                        backgroundColor: COLORS.blue,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: p === page ? '#fff' : COLORS.subText,
                      }}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* ── Live Alert Feed ── */}
        <View style={styles.card}>
          <SectionHeader
            icon="alert-circle"
            iconColor={COLORS.red}
            title="Live Alert Feed"
            badge={alerts.filter(a => !a.isResolved).length}
            badgeColor={COLORS.red}
          />
          {alerts.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={COLORS.green}
              />
              <Text style={styles.emptyText}>No active alerts</Text>
            </View>
          ) : (
            alerts.slice(0, 15).map(a => (
              <View
                key={a.id}
                style={[
                  styles.alertItem,
                  {
                    borderLeftColor:
                      SEVERITY_COLOR[a.severity] ?? COLORS.subText,
                    backgroundColor: a.isResolved
                      ? 'transparent'
                      : `${SEVERITY_COLOR[a.severity] ?? COLORS.subText}10`,
                  },
                ]}
              >
                <View style={styles.alertTopRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Text
                      style={[
                        styles.alertSeverity,
                        { color: SEVERITY_COLOR[a.severity] ?? COLORS.subText },
                      ]}
                    >
                      {a.severity}
                    </Text>
                    <Text style={styles.alertType}> {a.alertType}</Text>
                  </View>
                  {a.isResolved && (
                    <Ionicons
                      name="checkmark-circle"
                      size={13}
                      color={COLORS.green}
                    />
                  )}
                </View>
                <Text style={styles.alertMessage}>{a.message}</Text>
                <View style={styles.alertFooterRow}>
                  <Text style={styles.alertFooterText}>
                    {a.device?.deviceName ?? 'Unknown'}
                  </Text>
                  <Text style={styles.alertFooterText}>
                    {timeAgo(a.createdAt)}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* ── Devices needing attention ── */}
        <View style={styles.card}>
          <SectionHeader
            icon="pulse"
            iconColor={COLORS.yellow}
            title="Devices Needing Attention"
          />
          {criticalDevices.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={COLORS.green}
              />
              <Text style={styles.emptyText}>All devices healthy</Text>
            </View>
          ) : (
            criticalDevices.map(d => {
              const issues: string[] = [];
              if (d.soc < 15) issues.push('Low SOC');
              if (d.temperature > 45) issues.push('High Temp');
              if (d.status === 'OFFLINE') issues.push('Offline');
              if (d.status === 'WARNING') issues.push('Warning');
              if (d.healthScore < 60) issues.push('Poor Health');

              return (
                <TouchableOpacity
                  key={d.id}
                  onPress={() => handleSelectDevice(d)}
                  style={styles.criticalItem}
                >
                  <View style={styles.criticalTopRow}>
                    <View>
                      <Text style={styles.criticalName}>
                        {d.name ?? 'Unknown Device'}
                      </Text>
                      <Text style={styles.criticalType}>
                        {d.type ?? 'Unknown Type'}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.criticalScore,
                        { color: healthColor(d.healthScore) },
                      ]}
                    >
                      {d.healthScore}
                    </Text>
                  </View>
                  <View style={styles.issueRow}>
                    {issues.map(iss => (
                      <View key={iss} style={styles.issueTag}>
                        <Text style={styles.issueTagText}>{iss}</Text>
                      </View>
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* ── Fleet SOC distribution ── */}
        <View style={styles.card}>
          <SectionHeader
            icon="battery-half"
            iconColor={COLORS.green}
            title="Fleet SOC Distribution"
          />
          <View style={styles.socRingGrid}>
            {devices.slice(0, 12).map(d => (
              <TouchableOpacity
                key={d.id}
                onPress={() => handleSelectDevice(d)}
                style={styles.socRingItem}
              >
                <View style={styles.socRingCircleWrap}>
                  <View
                    style={[
                      styles.socRingCircle,
                      {
                        borderColor:
                          d.soc < 20
                            ? COLORS.red
                            : d.soc < 40
                            ? COLORS.yellow
                            : COLORS.green,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.socRingText,
                        {
                          color:
                            d.soc < 20
                              ? COLORS.red
                              : d.soc < 40
                              ? COLORS.yellow
                              : COLORS.green,
                        },
                      ]}
                    >
                      {d.soc}%
                    </Text>
                  </View>
                </View>
                <Text style={styles.socRingLabel} numberOfLines={1}>
                  {safeSlice(d.name ?? 'Unknown', 8)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* ── Temperature status ── */}
        <View style={styles.card}>
          <SectionHeader
            icon="thermometer"
            iconColor={COLORS.red}
            title="Temperature Status"
          />
          {devices.slice(0, 8).map(d => {
            const temp = Number.isFinite(d.temperature) ? d.temperature : 0;
            return (
              <View key={d.id} style={styles.tempRow}>
                <Text style={styles.tempName} numberOfLines={1}>
                  {safeSlice(d.name, 18)}
                </Text>
                <View style={styles.tempTrack}>
                  <View
                    style={[
                      styles.tempFill,
                      {
                        width: `${Math.min((temp / 60) * 100, 100)}%`,
                        backgroundColor:
                          temp > 50
                            ? COLORS.red
                            : temp > 40
                            ? COLORS.yellow
                            : temp > 30
                            ? COLORS.orange
                            : COLORS.green,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.tempValue,
                    { color: temp > 45 ? COLORS.red : COLORS.text },
                  ]}
                >
                  {safeToFixed(temp, 0)}°C
                </Text>
              </View>
            );
          })}
        </View>

        {/* ── Status distribution donut ── */}
        <View style={styles.card}>
          <SectionHeader
            icon="pie-chart"
            iconColor={COLORS.purple}
            title="Status Distribution"
          />
          {statusDist.length > 0 ? (
            <>
              <View style={{ alignItems: 'center', marginVertical: 8 }}>
                <PieChart
                  data={statusDist.map(d => ({
                    value: d.value,
                    color: d.color,
                  }))}
                  donut
                  radius={62}
                  innerRadius={38}
                  innerCircleColor={COLORS.card}
                />
              </View>
              <View style={{ gap: 6 }}>
                {statusDist.map(d => (
                  <View key={d.name} style={styles.legendRow}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <View
                        style={[styles.legendDot, { backgroundColor: d.color }]}
                      />
                      <Text style={styles.legendLabel}>{d.name}</Text>
                    </View>
                    <Text style={[styles.legendValue, { color: d.color }]}>
                      {d.value}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>No data</Text>
          )}
        </View>

        {/* ── Live Telemetry Stream ── */}
        <View style={styles.card}>
          <SectionHeader
            icon="radio"
            iconColor={COLORS.green}
            title="Live Telemetry Stream"
          />
          <View style={styles.liveBadgeRow}>
            <View style={styles.liveBadge}>
              <Text style={styles.liveBadgeText}>LIVE</Text>
            </View>
            <Text style={styles.streamCount}>
              {streamLog.length} events received
            </Text>
          </View>
          <View style={styles.streamLog}>
            {streamLog.length === 0 ? (
              <Text style={styles.emptyText}>
                Waiting for telemetry stream…
              </Text>
            ) : (
              streamLog.slice(0, 20).map(e => (
                <View key={e.id} style={styles.streamRow}>
                  <Text style={styles.streamTime}>{e.time}</Text>
                  <Text style={styles.streamLabel}>{e.label}</Text>
                  <Text style={[styles.streamValue, { color: e.color }]}>
                    {e.value}
                  </Text>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* ── Device Detail Modal ── */}
      <Modal
        visible={detailVisible}
        animationType="slide"
        transparent
        onRequestClose={closeDetail}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selectedDevice && (
              <>
                <View style={styles.modalHeader}>
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <Pulse
                      color={
                        STATUS_COLOR[selectedDevice.status] ?? COLORS.subText
                      }
                    />
                    <View>
                      <Text style={styles.modalTitle}>
                        {selectedDevice.name}
                      </Text>
                      <Text style={styles.modalSubtitle}>
                        {selectedDevice.type}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity onPress={closeDetail}>
                    <Ionicons name="close" size={22} color={COLORS.subText} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ padding: 18 }}>
                  <StatusPill status={selectedDevice.status} />

                  <Text style={styles.modalSectionLabel}>Live Metrics</Text>
                  {[
                    {
                      icon: 'battery-charging',
                      label: 'SOC',
                      value: `${selectedDevice.soc}%`,
                      color:
                        selectedDevice.soc < 20
                          ? COLORS.red
                          : selectedDevice.soc < 40
                          ? COLORS.yellow
                          : COLORS.green,
                    },
                    {
                      icon: 'flash',
                      label: 'Voltage',
                      value: `${safeToFixed(selectedDevice.voltage, 1)} V`,
                      color: COLORS.blue,
                    },
                    {
                      icon: 'pulse',
                      label: 'Current',
                      value: `${safeToFixed(selectedDevice.current, 1)} A`,
                      color: COLORS.yellow,
                    },
                    {
                      icon: 'thermometer',
                      label: 'Temperature',
                      value: `${safeToFixed(selectedDevice.temperature, 1)} °C`,
                      color:
                        Number(selectedDevice.temperature) > 45
                          ? COLORS.red
                          : COLORS.text,
                    },
                    {
                      icon: 'pulse-outline',
                      label: 'Health Score',
                      value: `${safeToFixed(
                        selectedDevice.healthScore,
                        0,
                      )}/100`,
                      color: healthColor(Number(selectedDevice.healthScore)),
                    },
                    {
                      icon: 'alert-circle',
                      label: 'Active Alerts',
                      value: String(selectedDevice.activeAlerts),
                      color:
                        selectedDevice.activeAlerts > 0
                          ? COLORS.red
                          : COLORS.green,
                    },
                    {
                      icon: 'time',
                      label: 'Last Seen',
                      value: timeAgo(selectedDevice.lastSeen),
                      color: COLORS.subText,
                    },
                    {
                      icon: 'wifi',
                      label: 'Signal',
                      value: signalLabel(selectedDevice.lastSeen).label,
                      color: signalLabel(selectedDevice.lastSeen).color,
                    },
                  ].map(({ icon, label, value, color }) => (
                    <View key={label} style={styles.modalMetricRow}>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <Ionicons name={icon} size={14} color={COLORS.dim} />
                        <Text style={styles.modalMetricLabel}>{label}</Text>
                      </View>
                      <Text style={[styles.modalMetricValue, { color }]}>
                        {value}
                      </Text>
                    </View>
                  ))}

                  <Text style={styles.modalSectionLabel}>
                    Telemetry History
                  </Text>
                  {chartData.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Ionicons name="pulse" size={26} color={COLORS.subText} />
                      <Text style={styles.emptyText}>
                        No telemetry history available
                      </Text>
                    </View>
                  ) : (
                    <>
                      {[
                        { key: 'soc', label: 'SOC (%)', color: COLORS.green },
                        {
                          key: 'temp',
                          label: 'Temperature (°C)',
                          color: COLORS.red,
                        },
                        {
                          key: 'volt',
                          label: 'Voltage (V)',
                          color: COLORS.blue,
                        },
                      ].map(({ key, label, color }) => (
                        <View key={key} style={{ marginBottom: 16 }}>
                          <Text style={styles.chartLabel}>{label}</Text>
                          <LineChart
                            data={chartData.map(c => ({
                              value: (c as any)[key],
                              label: c.t.slice(0, 5),
                            }))}
                            height={110}
                            width={SCREEN_WIDTH - 80}
                            color={color}
                            thickness={2}
                            startFillColor={color}
                            endFillColor={color}
                            startOpacity={0.3}
                            endOpacity={0}
                            areaChart
                            hideDataPoints
                            xAxisColor={COLORS.border}
                            yAxisColor={COLORS.border}
                            yAxisTextStyle={{
                              color: COLORS.subText,
                              fontSize: 9,
                            }}
                            xAxisLabelTextStyle={{
                              color: COLORS.subText,
                              fontSize: 9,
                            }}
                            noOfSections={3}
                            initialSpacing={4}
                          />
                        </View>
                      ))}
                    </>
                  )}
                </ScrollView>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  scrollContent: { padding: 16, paddingBottom: 40 },

  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: { color: COLORS.subText, fontSize: 13 },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerTitle: { color: COLORS.text, fontSize: 19, fontWeight: '700' },
  headerSub: { color: COLORS.subText, fontSize: 11, marginTop: 2 },

  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },

  refreshRateRow: { flexDirection: 'row', gap: 6, marginBottom: 14 },
  refreshRateChip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  refreshRateChipText: {
    color: COLORS.subText,
    fontSize: 12,
    fontWeight: '600',
  },

  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  kpiCard: {
    width: (SCREEN_WIDTH - 32 - 10) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,

    borderWidth: 1,
    borderColor: COLORS.border,

    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },

  kpiIcon: {
    width: 38,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    color: COLORS.subText,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: { fontSize: 20, fontWeight: '700', marginTop: 2 },
  kpiSub: { color: COLORS.subText, fontSize: 10, marginTop: 2 },

  secondaryStrip: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  secondaryItem: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
  },
  secondaryLabel: { color: COLORS.subText, fontSize: 10 },
  secondaryValue: { fontSize: 15, fontWeight: '700', marginTop: 4 },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,

    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
  },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  sectionHeaderText: {
    color: COLORS.text,
    fontWeight: '700',
    fontSize: 13,
    flex: 1,
  },
  sectionBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 5 },
  sectionBadgeText: { fontSize: 11, fontWeight: '700' },

  searchRow: { marginBottom: 8 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  searchInput: { flex: 1, color: COLORS.text, fontSize: 12 },

  filterRow: { marginBottom: 8 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
    backgroundColor: COLORS.card2,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 6,
  },
  filterChipText: { color: COLORS.subText, fontSize: 11, fontWeight: '600' },

  sortRow: { marginBottom: 10 },
  sortChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 4,
  },
  sortChipText: { color: COLORS.subText, fontSize: 11, fontWeight: '600' },

  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 6,
  },
  emptyText: { color: COLORS.subText, fontSize: 12 },

  deviceRow: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    backgroundColor: COLORS.card2,
  },
  deviceRowSelected: { borderColor: COLORS.blue },
  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: `${COLORS.blue}18`,
  },
  countText: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: '700',
  },
  deviceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,

    borderWidth: 1,
    borderColor: COLORS.border,

    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
  },
  deviceTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  progressTrack: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 6,
    overflow: 'hidden',
  },

  progressFill: { height: '100%', borderRadius: 6 },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  metricItem: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  metricValue: {
    color: COLORS.text,
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '700',
  },
  deviceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  footerText: { color: COLORS.subText, fontSize: 11 },
  pageButton: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  deviceRowTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  deviceName: { color: COLORS.text, fontWeight: '700', fontSize: 13 },
  deviceType: { color: COLORS.subText, fontSize: 11, marginTop: 1 },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusPillText: { fontSize: 10, fontWeight: '700' },

  socBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  socBarTrack: {
    flex: 1,
    height: 5,
    backgroundColor: COLORS.dim,
    borderRadius: 3,
  },
  socBarFill: { height: '100%', borderRadius: 3 },
  socBarText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 34,
    textAlign: 'right',
  },

  deviceMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  deviceMetric: { fontSize: 12, fontWeight: '600' },

  deviceFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  deviceFooterText: { color: COLORS.subText, fontSize: 11 },

  paginationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  paginationText: { color: COLORS.subText, fontSize: 11 },
  paginationBtns: { flexDirection: 'row', gap: 4 },
  pageBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: COLORS.dim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnText: { color: COLORS.subText, fontSize: 11 },

  alertItem: {
    borderLeftWidth: 3,
    borderRadius: 6,
    padding: 10,
    marginBottom: 6,
  },
  alertTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  alertSeverity: { fontSize: 10, fontWeight: '700' },
  alertType: { color: COLORS.subText, fontSize: 10 },
  alertMessage: {
    color: COLORS.text,
    fontSize: 12,
    marginTop: 3,
    marginBottom: 2,
  },
  alertFooterRow: { flexDirection: 'row', justifyContent: 'space-between' },
  alertFooterText: { color: COLORS.subText, fontSize: 10 },

  criticalItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  criticalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  criticalName: { color: COLORS.text, fontSize: 12, fontWeight: '600' },
  criticalType: { color: COLORS.subText, fontSize: 11, marginTop: 1 },
  criticalScore: { fontSize: 15, fontWeight: '700' },
  issueRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 6 },
  issueTag: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 5,
  },
  issueTagText: { color: COLORS.red, fontSize: 10, fontWeight: '600' },

  socRingGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  socRingItem: { width: 64, alignItems: 'center' },
  socRingCircleWrap: { marginBottom: 4 },
  socRingCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  socRingText: { fontSize: 10, fontWeight: '700' },
  socRingLabel: { color: COLORS.subText, fontSize: 9 },

  tempRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  tempName: { color: COLORS.subText, fontSize: 11, width: 80 },

  tempTrack: {
    flex: 1,
    height: 12,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },

  tempFill: { height: '100%', borderRadius: 3 },
  tempValue: { fontSize: 11, fontWeight: '700', width: 40, textAlign: 'right' },

  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { color: COLORS.subText, fontSize: 12 },
  legendValue: { fontSize: 13, fontWeight: '700' },

  liveBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  liveBadge: {
    backgroundColor: `${COLORS.green}20`,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 4,
  },
  liveBadgeText: { color: COLORS.green, fontSize: 10, fontWeight: '700' },
  streamCount: { color: COLORS.subText, fontSize: 11 },

  streamLog: { maxHeight: 200 },
  streamRow: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  streamTime: { color: COLORS.dim, fontSize: 11, minWidth: 60 },
  streamLabel: { color: COLORS.subText, fontSize: 11, minWidth: 46 },
  streamValue: { fontSize: 11, fontWeight: '700' },

  pulseWrap: {
    width: 12,
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: { position: 'absolute', width: 10, height: 10, borderRadius: 5 },
  pulseDot: { width: 10, height: 10, borderRadius: 5 },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  modalSubtitle: { color: COLORS.subText, fontSize: 12, marginTop: 2 },
  modalSectionLabel: {
    color: COLORS.subText,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 16,
    marginBottom: 8,
  },
  modalMetricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalMetricLabel: { color: COLORS.subText, fontSize: 12 },
  modalMetricValue: { fontSize: 13, fontWeight: '700' },
  chartLabel: {
    color: COLORS.subText,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
});
