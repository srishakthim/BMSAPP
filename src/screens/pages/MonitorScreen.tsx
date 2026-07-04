import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  RefreshControl,
  Dimensions,
  StyleSheet,
  Animated,
  Easing,
} from 'react-native';
import Svg, {
  Circle,
  Path,
  Line,
  Defs,
  LinearGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import Ionicons from 'react-native-vector-icons/Ionicons';
import api from '../../api/client';
import { getMyDevices } from '../../api/devices';
import { getUserAlertReport } from '../../api/reportService';

const C = {
  green: '#16A34A',
  blue: '#2563EB',
  yellow: '#F59E0B',
  red: '#DC2626',
  purple: '#7C3AED',
  orange: '#EA580C',
  bg: '#F5F7FB',
  card: '#FFFFFF',
  card2: '#F8FAFC',
  border: '#E5E7EB',
  text: '#111827',
  sub: '#6B7280',
  dim: '#9CA3AF',
} as const;

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: C.red,
  WARNING: C.yellow,
  INFO: C.blue,
};

const STATUS_COLOR: Record<string, string> = {
  ONLINE: C.green,
  OFFLINE: C.sub,
  WARNING: C.yellow,
  CRITICAL: C.red,
  MAINTENANCE: C.orange,
};

const REFRESH_OPTIONS = [5, 10, 30];
const SCREEN_W = Dimensions.get('window').width;
const CONTENT_PAD = 16;
const CHART_W = SCREEN_W - CONTENT_PAD * 2 - 28; // minus card padding

// ─── Types ────────────────────────────────────────────────────────────────────

interface LiveReading {
  soc: number;
  voltage: number;
  current: number;
  temperature: number;
  capacity: number;
  recordedAt: string;
}

interface TrendPoint {
  t: string;
  soc: number;
  temp: number;
  volt: number;
  curr: number;
}

interface FeedEntry {
  id: number;
  time: string;
  metric: string;
  value: string;
  color: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function healthScore(soc: number, temperature: number, status: string): number {
  let score = 100;
  if (soc < 20) score -= 25;
  else if (soc < 40) score -= 10;
  if (temperature > 50) score -= 25;
  else if (temperature > 40) score -= 10;
  if (status === 'OFFLINE') score -= 15;
  else if (status === 'WARNING') score -= 8;
  return Math.max(0, score);
}

function healthColor(score: number): string {
  if (score >= 80) return C.green;
  if (score >= 60) return C.yellow;
  return C.red;
}

function healthLabel(score: number): string {
  if (score >= 80) return 'Healthy';
  if (score >= 60) return 'Fair';
  return 'Critical';
}

function socColor(soc: number): string {
  if (soc >= 50) return C.green;
  if (soc >= 20) return C.yellow;
  return C.red;
}

function fmtTime(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes(),
  ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 5) return 'Just now';
  if (s < 60) return `${Math.round(s)}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

function mapHistory(records: any): TrendPoint[] {
  if (!Array.isArray(records)) {
    return [];
  }

  return records
    .slice()
    .reverse()
    .map(r => ({
      t: fmtTime(r.recordedAt),
      soc: Number((r.soc ?? 0).toFixed(1)),
      temp: Number((r.temperature ?? 0).toFixed(1)),
      volt: Number((r.voltage ?? 0).toFixed(2)),
      curr: Number((r.current ?? 0).toFixed(2)),
    }));
}

// ─── Ring Gauge (used for SOC + Health) ────────────────────────────────────────

function RingGauge({
  value,
  size = 170,
  strokeWidth = 14,
  color,
  centerLabel,
  centerSub,
}: {
  value: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color: string;
  centerLabel: string;
  centerSub?: string;
}) {
  const r = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const filled = (Math.max(0, Math.min(100, value)) / 100) * circumference;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg
        width={size}
        height={size}
        style={{ transform: [{ rotate: '-90deg' }] }}
      >
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${filled} ${circumference - filled}`}
          strokeLinecap="round"
        />
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <View
          style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontSize: size * 0.2, fontWeight: '800', color }}>
            {centerLabel}
          </Text>
          {centerSub ? (
            <Text
              style={{
                fontSize: size * 0.08,
                color: C.sub,
                fontWeight: '600',
                marginTop: 2,
              }}
            >
              {centerSub}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

// ─── Mini Area Chart (SVG) ──────────────────────────────────────────────────────

function MiniAreaChart({
  data,
  color,
  height = 150,
  width = CHART_W,
  domain,
  referenceLine,
  unit = '',
  gradientId,
}: {
  data: number[];
  color: string;
  height?: number;
  width?: number;
  domain?: [number, number];
  referenceLine?: number;
  unit?: string;
  gradientId: string;
}) {
  if (!data || data.length === 0) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: C.sub, fontSize: 12 }}>No trend data yet</Text>
      </View>
    );
  }

  const padTop = 10;
  const padBottom = 18;
  const chartH = height - padTop - padBottom;

  const min = domain ? domain[0] : Math.min(...data);
  const max = domain ? domain[1] : Math.max(...data);
  const range = max - min || 1;

  const stepX = data.length > 1 ? width / (data.length - 1) : width;
  const points = data.map((v, i) => {
    const x = i * stepX;
    const y = padTop + chartH - ((v - min) / range) * chartH;
    return { x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    linePath +
    ` L ${points[points.length - 1].x.toFixed(1)},${
      padTop + chartH
    } L ${points[0].x.toFixed(1)},${padTop + chartH} Z`;

  const refY =
    referenceLine !== undefined
      ? padTop + chartH - ((referenceLine - min) / range) * chartH
      : null;

  return (
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="5%" stopColor={color} stopOpacity={0.35} />
          <Stop offset="95%" stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />
      <Path d={linePath} stroke={color} strokeWidth={2.5} fill="none" />
      {refY !== null && (
        <Line
          x1={0}
          x2={width}
          y1={refY}
          y2={refY}
          stroke={C.red}
          strokeWidth={1}
          strokeDasharray="4,4"
          strokeOpacity={0.6}
        />
      )}
      {/* First / last x-axis labels */}
      <SvgText x={0} y={height - 4} fontSize={10} fill={C.sub}>
        {'' /* placeholder, real labels rendered outside SVG for crispness */}
      </SvgText>
    </Svg>
  );
}

// ─── Metric Card ──────────────────────────────────────────────────────────────

function MetricCard({
  icon,
  label,
  value,
  unit,
  color,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit: string;
  color: string;
  sub?: string;
}) {
  return (
    <View
      style={[
        styles.card,
        { flex: 1, borderTopWidth: 2, borderTopColor: color, padding: 14 },
      ]}
    >
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
        }}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.cardLabel}>{label}</Text>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'baseline',
              gap: 4,
              marginTop: 6,
            }}
          >
            <Text style={{ fontSize: 24, fontWeight: '800', color }}>
              {value}
            </Text>
            <Text style={{ fontSize: 13, color: C.sub }}>{unit}</Text>
          </View>
          {sub ? (
            <Text style={{ color: C.sub, fontSize: 11, marginTop: 4 }}>
              {sub}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 9,
            backgroundColor: `${color}22`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </View>
      </View>
    </View>
  );
}

// ─── Chart Card wrapper ─────────────────────────────────────────────────────────

function ChartCard({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={[styles.card, { padding: 14 }]}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          marginBottom: 10,
        }}
      >
        <Text style={{ color: C.text, fontWeight: '700', fontSize: 13 }}>
          {title}
        </Text>
        {badge ? (
          <View
            style={{
              backgroundColor: `${C.blue}25`,
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 4,
            }}
          >
            <Text style={{ color: C.blue, fontSize: 10, fontWeight: '700' }}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

// ─── Charging Badge ───────────────────────────────────────────────────────────

function ChargingBadge({ current }: { current: number }) {
  const abs = Math.abs(current);
  if (abs < 0.5) {
    return (
      <View style={styles.chargeBadge}>
        <Ionicons name="remove" size={18} color={C.sub} />
        <View>
          <Text style={{ color: C.text, fontWeight: '700', fontSize: 14 }}>
            Idle
          </Text>
          <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
            No charge flow
          </Text>
        </View>
      </View>
    );
  }
  const charging = current > 0;
  const color = charging ? C.green : C.yellow;
  return (
    <View
      style={[
        styles.chargeBadge,
        { backgroundColor: `${color}15`, borderColor: `${color}40` },
      ]}
    >
      {charging ? (
        <Ionicons name="arrow-up" size={18} color={color} />
      ) : (
        <Ionicons name="arrow-down" size={18} color={color} />
      )}
      <View>
        <Text style={{ color, fontWeight: '700', fontSize: 14 }}>
          {charging ? 'Charging' : 'Discharging'}
        </Text>
        <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
          {charging ? '+' : '-'}
          {abs.toFixed(1)} A
        </Text>
      </View>
    </View>
  );
}

// ─── Pulse dot ────────────────────────────────────────────────────────────────

function Pulse({ color }: { color: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 2.5,
          duration: 1500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 1500,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale, opacity]);

  return (
    <View style={{ width: 10, height: 10 }}>
      <Animated.View
        style={{
          position: 'absolute',
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: color,
          transform: [{ scale }],
          opacity,
        }}
      />
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

// ─── Spinning icon wrapper ──────────────────────────────────────────────────────

function Spinner({
  size = 32,
  color = C.blue,
  spinning = true,
}: {
  size?: number;
  color?: string;
  spinning?: boolean;
}) {
  const rotate = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (spinning) {
      rotate.setValue(0);
      loop = Animated.loop(
        Animated.timing(rotate, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      loop.start();
    }
    return () => loop?.stop();
  }, [spinning, rotate]);
  const spin = rotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <Animated.View style={{ transform: [{ rotate: spin }] }}>
      <Ionicons name="refresh" size={size} color={color} />
    </Animated.View>
  );
}

// ─── No Device Empty State ────────────────────────────────────────────────────

function NoDevice() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        backgroundColor: '#F5F7FB',
      }}
    >
      <Ionicons name="battery" size={56} color={C.dim} />
      <Text style={{ color: C.text, fontSize: 16, fontWeight: '600' }}>
        No device assigned
      </Text>
      <Text style={{ color: C.sub, fontSize: 13 }}>
        Contact your administrator to get a battery assigned.
      </Text>
    </View>
  );
}

// ─── Main Screen ────────────────────────────────────────────────────────────────

export default function MonitorScreen() {
  const [devices, setDevices] = useState<any[]>([]);
  const [deviceId, setDeviceId] = useState<string>('');
  const [deviceInfo, setDeviceInfo] = useState<any>(null);

  const [live, setLive] = useState<LiveReading | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<any[]>([]);
  const [feed, setFeed] = useState<FeedEntry[]>([]);

  const [refreshRate, setRefreshRate] = useState(10);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [noTelemetry, setNoTelemetry] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [, forceTick] = useState(0);

  const feedIdRef = useRef(0);

  // ── Load devices ──────────────────────────────────────────────────────────
  useEffect(() => {
    getMyDevices()
      .then((res: any) => {
        const list: any[] = Array.isArray(res?.data) ? res.data : [];
        setDevices(list);
        if (list.length > 0) {
          setDeviceId(list[0].deviceId);
          setDeviceInfo(list[0]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ── Fetch live data ───────────────────────────────────────────────────────
  const fetchLive = useCallback(async (id: string, showRefreshing = false) => {
    if (!id) return;
    if (showRefreshing) setRefreshing(true);

    try {
      const [telRes, histRes, alertRes] = await Promise.allSettled([
        api.get(`/telemetry/${id}/latest`),
        api.get(`/telemetry/${id}/history?limit=40`),
        getUserAlertReport({ deviceId: id }),
      ]);

      if (telRes.status === 'fulfilled' && (telRes.value as any)?.data) {
        const d = (telRes.value as any).data;
        setLive({
          soc: d.soc ?? 0,
          voltage: d.voltage ?? 0,
          current: d.current ?? 0,
          temperature: d.temperature ?? 0,
          capacity: d.capacity ?? 0,
          recordedAt: d.recordedAt ?? new Date().toISOString(),
        });
        setLastUpdated(d.recordedAt ?? new Date().toISOString());
        setNoTelemetry(false);

        const metrics = [
          { metric: 'SOC', value: `${d.soc?.toFixed(1)}%`, color: C.green },
          {
            metric: 'Temp',
            value: `${d.temperature?.toFixed(1)}°C`,
            color: C.red,
          },
          {
            metric: 'Voltage',
            value: `${d.voltage?.toFixed(2)}V`,
            color: C.blue,
          },
          {
            metric: 'Current',
            value: `${d.current?.toFixed(2)}A`,
            color: C.yellow,
          },
        ];
        const pick = metrics[feedIdRef.current % metrics.length];
        const entry: FeedEntry = {
          id: ++feedIdRef.current,
          time: fmtTime(new Date().toISOString()),
          metric: pick.metric,
          value: pick.value,
          color: pick.color,
        };
        setFeed(prev => [entry, ...prev.slice(0, 59)]);
      } else {
        setNoTelemetry(true);
      }
      if (histRes.status === 'fulfilled') {
        console.log(histRes.value);

        const response = histRes.value;

        const records = Array.isArray(response)
          ? response
          : response?.data ?? [];

        setTrend(mapHistory(records));
      }

      if (alertRes.status === 'fulfilled') {
        const data = (alertRes.value as any)?.data;
        const all: any[] = data?.alerts ?? [];
        setActiveAlerts(all.filter((a: any) => !a.isResolved).slice(0, 10));
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!deviceId) return;
    fetchLive(deviceId);
  }, [deviceId, fetchLive]);

  useEffect(() => {
    if (!deviceId) return;
    const id = setInterval(() => fetchLive(deviceId), refreshRate * 1000);
    return () => clearInterval(id);
  }, [deviceId, refreshRate, fetchLive]);

  // Re-render every 5s so "time ago" labels stay fresh
  useEffect(() => {
    const id = setInterval(() => forceTick(t => t + 1), 5000);
    return () => clearInterval(id);
  }, []);

  const selectDevice = (reg: any) => {
    setDeviceId(reg.deviceId);
    setDeviceInfo(reg);
    setLive(null);
    setTrend([]);
    setActiveAlerts([]);
    setFeed([]);
    setDropdownOpen(false);
    setNoTelemetry(false);
  };

  const deviceStatus = deviceInfo?.device?.status ?? 'OFFLINE';
  const score = live
    ? healthScore(live.soc, live.temperature, deviceStatus)
    : 0;
  const power = live ? +Math.abs(live.voltage * live.current).toFixed(0) : 0;

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          backgroundColor: '#F5F7FB',
        }}
      >
        <Spinner size={32} />
        <Text style={{ color: C.sub, fontSize: 14 }}>Loading monitor…</Text>
      </View>
    );
  }

  if (devices.length === 0) return <NoDevice />;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: CONTENT_PAD, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchLive(deviceId, true)}
            tintColor={C.blue}
          />
        }
      >
        {/* ── Header ── */}
        <View style={styles.headerRow}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              flex: 1,
            }}
          >
            <Pulse
              color={
                deviceStatus === 'ONLINE'
                  ? C.green
                  : STATUS_COLOR[deviceStatus] ?? C.sub
              }
            />
            <View>
              <Text style={{ color: C.text, fontSize: 19, fontWeight: '700' }}>
                Live Monitor
              </Text>
              <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
                {lastUpdated
                  ? `Last updated ${timeAgo(lastUpdated)}`
                  : 'Waiting for data…'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={() => fetchLive(deviceId, true)}
            disabled={refreshing}
            style={styles.refreshBtn}
          >
            <Spinner size={15} color={C.text} spinning={refreshing} />
          </TouchableOpacity>
        </View>

        {/* ── Device selector + refresh rate row ── */}
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
          {devices.length > 1 && (
            <TouchableOpacity
              style={styles.deviceSelector}
              onPress={() => setDropdownOpen(true)}
            >
              <Ionicons name="hardware-chip-outline" size={14} color={C.blue} />
              <Text
                style={{ color: C.text, fontSize: 13, flex: 1 }}
                numberOfLines={1}
              >
                {deviceInfo?.deviceName ?? 'Select device'}
              </Text>
              <Ionicons name="chevron-down" size={13} color={C.sub} />
            </TouchableOpacity>
          )}
          <View style={styles.refreshRateGroup}>
            {REFRESH_OPTIONS.map(r => (
              <TouchableOpacity
                key={r}
                onPress={() => setRefreshRate(r)}
                style={{
                  paddingVertical: 7,
                  paddingHorizontal: 12,
                  backgroundColor: refreshRate === r ? C.blue : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: refreshRate === r ? '#fff' : C.sub,
                  }}
                >
                  {r}s
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Device dropdown modal */}
        <Modal
          visible={dropdownOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setDropdownOpen(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setDropdownOpen(false)}
          >
            <View style={styles.dropdownSheet}>
              <FlatList
                data={devices}
                keyExtractor={d => d.deviceId}
                renderItem={({ item: d }) => (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => selectDevice(d)}
                  >
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        backgroundColor:
                          STATUS_COLOR[d.device?.status ?? 'OFFLINE'] ?? C.sub,
                      }}
                    />
                    <Text
                      style={{
                        color: d.deviceId === deviceId ? C.green : C.text,
                        fontSize: 14,
                      }}
                    >
                      {d.deviceName}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </TouchableOpacity>
        </Modal>

        {/* ── No telemetry notice ── */}
        {noTelemetry && (
          <View style={styles.noticeBox}>
            <Ionicons name="information-circle" size={14} color={C.yellow} />
            <Text style={{ color: C.yellow, fontSize: 13, flex: 1 }}>
              No telemetry data found for this device. Data will appear once the
              device starts reporting.
            </Text>
          </View>
        )}

        {/* ── SOC Gauge ── */}
        <View
          style={[
            styles.card,
            { alignItems: 'center', paddingVertical: 20, marginBottom: 14 },
          ]}
        >
          <RingGauge
            value={live?.soc ?? 0}
            size={170}
            color={socColor(live?.soc ?? 0)}
            centerLabel={(live?.soc ?? 0).toFixed(0)}
            centerSub="% SOC"
          />
          <Text style={styles.cardLabel}>State of Charge</Text>
        </View>

        {/* ── Battery Status ── */}
        <View style={[styles.card, { padding: 16, marginBottom: 14 }]}>
          <Text style={[styles.cardLabel, { marginBottom: 12 }]}>
            Battery Status
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: `${STATUS_COLOR[deviceStatus] ?? C.sub}18`,
                borderColor: `${STATUS_COLOR[deviceStatus] ?? C.sub}40`,
              },
            ]}
          >
            {deviceStatus === 'ONLINE' ? (
              <Ionicons name="wifi" size={14} color={C.green} />
            ) : (
              <Ionicons name="cloud-offline-outline" size={14} color={C.sub} />
            )}
            <Text
              style={{
                color: STATUS_COLOR[deviceStatus] ?? C.sub,
                fontWeight: '700',
                fontSize: 14,
              }}
            >
              {deviceStatus}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {[
              {
                label: 'SOC',
                value: `${live?.soc?.toFixed(1) ?? '—'}%`,
                color: socColor(live?.soc ?? 0),
              },
              {
                label: 'Voltage',
                value: `${live?.voltage?.toFixed(2) ?? '—'} V`,
                color: C.blue,
              },
              {
                label: 'Current',
                value: `${live?.current?.toFixed(2) ?? '—'} A`,
                color: C.yellow,
              },
              {
                label: 'Temperature',
                value: `${live?.temperature?.toFixed(1) ?? '—'} °C`,
                color:
                  live?.temperature && live.temperature > 45 ? C.red : C.text,
              },
            ].map(({ label, value, color }) => (
              <View
                key={label}
                style={{
                  width: '47%',
                  backgroundColor: C.card2,
                  borderRadius: 8,
                  padding: 10,
                }}
              >
                <Text style={{ color: C.sub, fontSize: 11, marginBottom: 4 }}>
                  {label}
                </Text>
                <Text style={{ color, fontWeight: '700', fontSize: 16 }}>
                  {value}
                </Text>
              </View>
            ))}
          </View>

          <View style={{ marginTop: 12 }}>
            <ChargingBadge current={live?.current ?? 0} />
          </View>
        </View>

        {/* ── Health Score ── */}
        <View
          style={[
            styles.card,
            { alignItems: 'center', paddingVertical: 20, marginBottom: 14 },
          ]}
        >
          <Text style={[styles.cardLabel, { marginBottom: 8 }]}>
            Battery Health
          </Text>
          <RingGauge
            value={score}
            size={110}
            strokeWidth={10}
            color={healthColor(score)}
            centerLabel={String(score)}
            centerSub="/100"
          />
          <View
            style={{
              backgroundColor: `${healthColor(score)}22`,
              paddingHorizontal: 12,
              paddingVertical: 4,
              borderRadius: 20,
              marginTop: 8,
            }}
          >
            <Text
              style={{
                color: healthColor(score),
                fontSize: 12,
                fontWeight: '700',
              }}
            >
              {healthLabel(score)}
            </Text>
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              marginTop: 8,
            }}
          >
            <Ionicons name="time" size={11} color={C.sub} />
            <Text style={{ color: C.sub, fontSize: 11 }}>
              {timeAgo(lastUpdated)}
            </Text>
          </View>
        </View>

        {/* ── Metric Cards (2x2) ── */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 10 }}>
          <MetricCard
            icon={<Ionicons name="speedometer" size={16} color={C.blue} />}
            label="Voltage"
            value={live?.voltage?.toFixed(2) ?? '—'}
            unit="V"
            color={C.blue}
            sub="Pack voltage"
          />
          <MetricCard
            icon={<Ionicons name="flash" size={16} color={C.yellow} />}
            label="Current"
            value={live?.current?.toFixed(2) ?? '—'}
            unit="A"
            color={C.yellow}
            sub={
              live
                ? live.current > 0
                  ? 'Charging'
                  : live.current < 0
                  ? 'Discharging'
                  : 'Idle'
                : '—'
            }
          />
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
          <MetricCard
            icon={
              <Ionicons
                name="thermometer"
                size={16}
                color={
                  live?.temperature && live.temperature > 45 ? C.red : C.text
                }
              />
            }
            label="Temperature"
            value={live?.temperature?.toFixed(1) ?? '—'}
            unit="°C"
            color={
              live?.temperature && live.temperature > 45
                ? C.red
                : live?.temperature && live.temperature > 35
                ? C.yellow
                : C.text
            }
            sub={
              live?.temperature && live.temperature > 45 ? '⚠ High' : 'Normal'
            }
          />
          <MetricCard
            icon={<Ionicons name="bulb" size={16} color={C.purple} />}
            label="Power"
            value={power}
            unit="W"
            color={C.purple}
            sub={`${live?.capacity?.toFixed(1) ?? '—'} kWh capacity`}
          />
        </View>

        {/* ── SOC Trend ── */}
        <View style={{ marginBottom: 14 }}>
          <ChartCard title="Live SOC Trend" badge="Real-time">
            <MiniAreaChart
              data={trend.map(t => t.soc)}
              color={C.green}
              domain={[0, 100]}
              referenceLine={20}
              gradientId="gSoc"
            />
            {trend.length > 0 && (
              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginTop: 4,
                }}
              >
                <Text style={{ color: C.sub, fontSize: 10 }}>{trend[0].t}</Text>
                <Text style={{ color: C.sub, fontSize: 10 }}>
                  {trend[trend.length - 1].t}
                </Text>
              </View>
            )}
          </ChartCard>
        </View>

        {/* ── Temperature Trend ── */}
        <View style={{ marginBottom: 14 }}>
          <ChartCard title="Temperature Trend" badge="°C">
            <MiniAreaChart
              data={trend.map(t => t.temp)}
              color={C.red}
              referenceLine={45}
              height={140}
              gradientId="gTemp"
            />
          </ChartCard>
        </View>

        {/* ── Voltage Trend ── */}
        <View style={{ marginBottom: 14 }}>
          <ChartCard title="Voltage Trend" badge="V">
            <MiniAreaChart
              data={trend.map(t => t.volt)}
              color={C.blue}
              height={140}
              gradientId="gVolt"
            />
          </ChartCard>
        </View>

        {/* ── Active Alerts ── */}
        <View
          style={[
            styles.card,
            { padding: 0, overflow: 'hidden', marginBottom: 14 },
          ]}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="alert" size={14} color={C.red} />
            <Text style={styles.sectionTitle}>Active Alerts</Text>
            {activeAlerts.length > 0 && (
              <View style={styles.countPill}>
                <Text
                  style={{ color: '#fff', fontSize: 10, fontWeight: '700' }}
                >
                  {activeAlerts.length}
                </Text>
              </View>
            )}
          </View>
          {activeAlerts.length === 0 ? (
            <View
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                padding: 24,
                gap: 8,
              }}
            >
              <Ionicons name="checkmark-circle" size={26} color={C.green} />
              <Text style={{ color: C.green, fontSize: 13, fontWeight: '600' }}>
                No Active Alerts
              </Text>
              <Text style={{ color: C.sub, fontSize: 12 }}>
                Your battery is operating normally
              </Text>
            </View>
          ) : (
            <View style={{ padding: 6 }}>
              {activeAlerts.map(a => (
                <View
                  key={a.id}
                  style={{
                    padding: 12,
                    margin: 4,
                    borderRadius: 8,
                    backgroundColor: `${SEVERITY_COLOR[a.severity] ?? C.sub}12`,
                    borderWidth: 1,
                    borderColor: `${SEVERITY_COLOR[a.severity] ?? C.sub}30`,
                    borderLeftWidth: 3,
                    borderLeftColor: SEVERITY_COLOR[a.severity] ?? C.sub,
                  }}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Text
                      style={{
                        color: SEVERITY_COLOR[a.severity],
                        fontWeight: '700',
                        fontSize: 12,
                      }}
                    >
                      {a.severity}
                    </Text>
                    <Text style={{ color: C.sub, fontSize: 11 }}>
                      {timeAgo(a.createdAt)}
                    </Text>
                  </View>
                  <Text style={{ color: C.text, fontSize: 13, marginTop: 4 }}>
                    {a.message}
                  </Text>
                  <Text style={{ color: C.sub, fontSize: 11, marginTop: 2 }}>
                    {a.alertType}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* ── Device Info ── */}
        <View
          style={[
            styles.card,
            { padding: 0, overflow: 'hidden', marginBottom: 14 },
          ]}
        >
          <View style={styles.sectionHeader}>
            <Ionicons name="information-circle" size={14} color={C.blue} />
            <Text style={styles.sectionTitle}>Device Information</Text>
          </View>
          <View style={{ paddingHorizontal: 16 }}>
            {[
              { label: 'Device Name', value: deviceInfo?.deviceName ?? '—' },
              {
                label: 'Device Type',
                value: deviceInfo?.device?.deviceType ?? '—',
              },
              { label: 'Battery Type', value: deviceInfo?.batteryType ?? '—' },
              {
                label: 'Capacity',
                value: deviceInfo?.device?.totalCapacityKWh
                  ? `${deviceInfo.device.totalCapacityKWh} kWh`
                  : '—',
              },
              {
                label: 'Serial Number',
                value: deviceInfo?.device?.serialNumber ?? '—',
              },
              { label: 'Status', value: deviceStatus },
              {
                label: 'Registered',
                value: deviceInfo?.registeredAt
                  ? new Date(deviceInfo.registeredAt).toLocaleDateString()
                  : '—',
              },
              {
                label: 'Subscription',
                value: deviceInfo?.dataSubscription ?? '—',
              },
            ].map(({ label, value }, idx, arr) => (
              <View
                key={label}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  borderBottomWidth: idx === arr.length - 1 ? 0 : 1,
                  borderBottomColor: C.border,
                }}
              >
                <Text style={{ color: C.sub, fontSize: 12 }}>{label}</Text>
                <Text
                  style={{
                    color:
                      label === 'Status'
                        ? STATUS_COLOR[value] ?? C.text
                        : C.text,
                    fontSize: 13,
                    fontWeight: label === 'Status' ? '700' : '500',
                  }}
                >
                  {value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Telemetry Feed ── */}
        <View style={[styles.card, { padding: 0, overflow: 'hidden' }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="flash" size={14} color={C.green} />
            <Text style={styles.sectionTitle}>Telemetry Feed</Text>
            <View
              style={{
                backgroundColor: `${C.green}25`,
                paddingHorizontal: 7,
                paddingVertical: 1,
                borderRadius: 4,
              }}
            >
              <Text style={{ color: C.green, fontSize: 10, fontWeight: '700' }}>
                LIVE
              </Text>
            </View>
            <Text style={{ color: C.sub, fontSize: 11, marginLeft: 4 }}>
              Updates every {refreshRate}s
            </Text>
          </View>
          <View style={{ maxHeight: 220 }}>
            {feed.length === 0 ? (
              <Text style={{ color: C.sub, padding: 16, fontSize: 12 }}>
                Waiting for telemetry…
              </Text>
            ) : (
              <ScrollView nestedScrollEnabled>
                {feed.map(e => (
                  <View key={e.id} style={styles.feedRow}>
                    <Text style={{ color: C.dim, minWidth: 60, fontSize: 12 }}>
                      {e.time}
                    </Text>
                    <Text style={{ color: C.sub, minWidth: 60, fontSize: 12 }}>
                      {e.metric}
                    </Text>
                    <Text
                      style={{
                        color: e.color,
                        fontWeight: '700',
                        fontSize: 12,
                      }}
                    >
                      {e.value}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 3,
  },
  cardLabel: {
    color: C.sub,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
    flex: 1,
  },
  refreshRateGroup: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    overflow: 'hidden',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.15)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dropdownSheet: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    maxHeight: 320,
    overflow: 'hidden',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  chargeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  sectionTitle: {
    color: C.text,
    fontWeight: '700',
    fontSize: 13,
  },
  countPill: {
    backgroundColor: C.red,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
    marginLeft: 'auto',
  },
  feedRow: {
    flexDirection: 'row',
    gap: 14,
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
});
