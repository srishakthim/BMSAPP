import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  FlatList,
  ActivityIndicator,
  Dimensions,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import MapView, {
  Marker,
  Callout,
  PROVIDER_GOOGLE,
  Region,
} from 'react-native-maps';
import Ionicons from 'react-native-vector-icons/Ionicons';
import api from '../../../api/client';

// ─── Constants ────────────────────────────────────────────────────────────────

const C = {
  green: '#22C55E',
  blue: '#2563EB',
  yellow: '#F59E0B',
  red: '#EF4444',
  purple: '#8B5CF6',

  bg: '#F5F7FB',
  card: '#FFFFFF',
  card2: '#F8FAFC',

  border: '#E5E7EB',

  text: '#111827',
  sub: '#6B7280',
  dim: '#9CA3AF',
} as const;

const STATUS_COLOR: Record<string, string> = {
  ONLINE: '#00E676',
  OFFLINE: '#6B7FA3',
  WARNING: '#FFB300',
  CRITICAL: '#FF5252',
  MAINTENANCE: '#FF6D00',
};

const STATUS_ORDER = [
  'ONLINE',
  'WARNING',
  'CRITICAL',
  'OFFLINE',
  'MAINTENANCE',
];

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Types ────────────────────────────────────────────────────────────────────

interface MapDevice {
  id: string;
  deviceName: string;
  latitude: number;
  longitude: number;
  locationName: string | null;
  status: string;
  latestSoc: number | null;
}

interface DeviceDetail {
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

interface Fleet {
  totalDevices: number;
  onlineDevices: number;
  offlineDevices: number;
  warningDevices: number;
  criticalAlerts: number;
  fleetHealthScore: number;
}

type Selected = (MapDevice & Partial<DeviceDetail>) | null;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return 'Never';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 10) return 'Just now';
  if (s < 60) return `${Math.round(s)}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

function healthColor(s: number) {
  if (s >= 80) return C.green;
  if (s >= 60) return C.yellow;
  return C.red;
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label,
  value,
  icon,
  color,
  sub,
}: {
  label: string;
  value: number | string;
  icon: React.ReactNode;
  color: string;
  sub?: string;
}) {
  return (
    <View style={styles.kpiCard}>
      <View style={[styles.kpiIconWrap, { backgroundColor: color + '15' }]}>
        {icon}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.kpiLabel}>{label}</Text>
        <Text style={[styles.kpiValue, { color }]}>{value}</Text>
        {sub ? <Text style={styles.kpiSub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

// ─── Spinning refresh icon ──────────────────────────────────────────────────

function SpinningIcon({
  spinning,
  children,
}: {
  spinning: boolean;
  children: React.ReactNode;
}) {
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (spinning) {
      spin.setValue(0);
      loop = Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
      loop.start();
    } else {
      spin.stopAnimation();
      spin.setValue(0);
    }
    return () => loop?.stop();
  }, [spinning]);

  const rotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      {children}
    </Animated.View>
  );
}

// ─── Status filter chip ─────────────────────────────────────────────────────

function StatusChip({
  status,
  active,
  count,
  onPress,
}: {
  status: string;
  active: boolean;
  count: number;
  onPress: () => void;
}) {
  const color = STATUS_COLOR[status] ?? C.sub;
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        {
          borderColor: active ? color : C.border,
          backgroundColor: active ? color + '15' : 'transparent',
        },
      ]}
    >
      <View
        style={[styles.chipDot, { backgroundColor: active ? color : C.dim }]}
      />
      <Text style={[styles.chipText, { color: active ? color : C.sub }]}>
        {status} <Text style={styles.chipCount}>({count})</Text>
      </Text>
    </TouchableOpacity>
  );
}

// ─── Device Detail Panel (shared: bottom sheet style) ──────────────────────

function DeviceDetailPanel({
  device,
  onClose,
}: {
  device: Selected;
  onClose: () => void;
}) {
  if (!device) return null;
  const status = device.status;
  const color = STATUS_COLOR[status] ?? C.sub;
  const name = (device as any).deviceName ?? (device as any).name;

  const metrics = [
    {
      icon: <Ionicons name="battery-charging" size={16} color={C.dim} />,
      label: 'SOC',
      value: `${(device as any).soc ?? device.latestSoc ?? '—'}%`,
      color: C.green,
    },
    {
      icon: <Ionicons name="flash" size={16} color={C.dim} />,
      label: 'Voltage',
      value: `${(device as any).voltage?.toFixed?.(2) ?? '—'} V`,
      color: C.blue,
    },
    {
      icon: <Ionicons name="zap" size={16} color={C.dim} />,
      label: 'Current',
      value: `${(device as any).current?.toFixed?.(2) ?? '—'} A`,
      color: C.yellow,
    },
    {
      icon: <Ionicons name="thermometer" size={16} color={C.dim} />,
      label: 'Temperature',
      value: `${(device as any).temperature?.toFixed?.(1) ?? '—'} °C`,
      color: (device as any).temperature > 45 ? C.red : C.text,
    },
    {
      icon: <Ionicons name="activity" size={16} color={C.dim} />,
      label: 'Health',
      value: `${(device as any).healthScore ?? '—'}/100`,
      color: healthColor((device as any).healthScore ?? 0),
    },
    {
      icon: <Ionicons name="alert-triangle" size={16} color={C.dim} />,
      label: 'Alerts',
      value: String((device as any).activeAlerts ?? 0),
      color: (device as any).activeAlerts > 0 ? C.red : C.green,
    },
  ];

  return (
    <View style={styles.detailPanel}>
      <View style={styles.detailHeader}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            flexShrink: 1,
          }}
        >
          <View style={[styles.dot10, { backgroundColor: color }]} />
          <Text style={styles.detailName} numberOfLines={1}>
            {name}
          </Text>
          <View style={[styles.statusPill, { backgroundColor: color + '15' }]}>
            <Text style={[styles.statusPillText, { color }]}>{status}</Text>
          </View>
        </View>
        <TouchableOpacity
          onPress={onClose}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={18} color={C.sub} />
        </TouchableOpacity>
      </View>

      {(device as any).locationName ? (
        <View style={styles.detailLocationRow}>
          <Ionicons name="map-pin" size={11} color={C.sub} />
          <Text style={styles.detailLocationText}>
            {(device as any).locationName}
          </Text>
        </View>
      ) : null}

      <View style={styles.metricsGrid}>
        {metrics.map(m => (
          <View key={m.label} style={styles.metricCell}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                marginBottom: 6,
              }}
            >
              {m.icon}
              <Text style={styles.metricLabel}>{m.label}</Text>
            </View>
            <Text style={[styles.metricValue, { color: m.color }]}>
              {m.value}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.detailMetaRow}>
        <Text style={styles.detailMetaText}>
          Type:{' '}
          <Text style={styles.detailMetaStrong}>
            {(device as any).type ?? '—'}
          </Text>
        </Text>
        <Text style={styles.detailMetaText}>
          Assigned:{' '}
          <Text style={styles.detailMetaStrong}>
            {(device as any).assignedTo ?? '—'}
          </Text>
        </Text>
        <Text style={styles.detailMetaText}>
          Last seen:{' '}
          <Text style={styles.detailMetaStrong}>
            {timeAgo((device as any).lastSeen)}
          </Text>
        </Text>
        <Text style={styles.detailMetaText}>
          Capacity:{' '}
          <Text style={styles.detailMetaStrong}>
            {(device as any).capacity ?? '—'} kWh
          </Text>
        </Text>
      </View>
    </View>
  );
}

// ─── Main Screen ────────────────────────────────────────────────────────────

export default function AdminMapScreen() {
  const mapRef = useRef<MapView>(null);

  const [mapDevices, setMapDevices] = useState<MapDevice[]>([]);
  const [allDevices, setAllDevices] = useState<DeviceDetail[]>([]);
  const [fleet, setFleet] = useState<Fleet | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<Selected>(null);

  const [statusFilter, setStatusFilter] = useState<Set<string>>(
    new Set(STATUS_ORDER),
  );
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ── Fetch data ────────────────────────────────────────────────────────────

  const fetchData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);
    try {
      const [mapRes, devRes, fleetRes] = await Promise.allSettled([
        api.get('/devices/map'),
        api.get('/reports/devices'),
        api.get('/reports/fleet'),
      ]);
      if (mapRes.status === 'fulfilled') {
        setMapDevices(mapRes.value.data.data ?? []);
      }

      if (devRes.status === 'fulfilled') {
        setAllDevices(devRes.value.data.data ?? []);
      }

      if (fleetRes.status === 'fulfilled') {
        setFleet(fleetRes.value.data.data ?? null);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Refresh every 30s ─────────────────────────────────────────────────────

  useEffect(() => {
    const id = setInterval(() => fetchData(), 30_000);
    return () => clearInterval(id);
  }, [fetchData]);

  // ── Fit map to visible markers whenever data/filter changes ────────────────

  console.log('mapDevices:', mapDevices);
  console.log('allDevices:', allDevices);
  console.log('fleet:', fleet);
  console.log('statusFilter:', statusFilter);
  console.log('selectedDevice:', selectedDevice);

  const visibleMapDevices = mapDevices.filter(d => statusFilter.has(d.status));

  useEffect(() => {
    if (!mapRef.current || visibleMapDevices.length === 0 || selectedDevice)
      return;
    const coords = visibleMapDevices.map(d => ({
      latitude: d.latitude,
      longitude: d.longitude,
    }));
    mapRef.current.fitToCoordinates(coords, {
      edgePadding: { top: 60, right: 60, bottom: 60, left: 60 },
      animated: true,
    });
  }, [mapDevices, statusFilter]);

  // ── Fly to device ─────────────────────────────────────────────────────────

  const flyTo = (d: MapDevice) => {
    mapRef.current?.animateToRegion(
      {
        latitude: d.latitude,
        longitude: d.longitude,
        latitudeDelta: 0.15,
        longitudeDelta: 0.15,
      } as Region,
      800,
    );
    const detail = allDevices.find(a => a.id === d.id);
    setSelectedDevice({ ...d, ...(detail ?? {}) } as any);
  };

  // ── Filtered lists ──────────────────────────────────────────────────────────

  const filteredList = allDevices.filter(d => {
    if (!statusFilter.has(d.status)) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        d.name.toLowerCase().includes(q) ||
        (d.type ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const criticalDevices = allDevices
    .filter(
      d =>
        d.status === 'WARNING' ||
        d.activeAlerts > 0 ||
        d.healthScore < 60 ||
        d.temperature > 45 ||
        d.soc < 15,
    )
    .sort((a, b) => a.healthScore - b.healthScore)
    .slice(0, 8);

  const toggleStatus = (s: string) => {
    setStatusFilter(prev => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <Ionicons name="map" size={36} color={C.blue} />
        <ActivityIndicator color={C.blue} style={{ marginTop: 10 }} />
        <Text style={styles.loadingText}>Loading map data…</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Fleet Map View</Text>
            <Text style={styles.headerSub}>
              {mapDevices.length} devices with GPS · {allDevices.length} total
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => fetchData(true)}
            disabled={refreshing}
            style={styles.refreshBtn}
          >
            <SpinningIcon spinning={refreshing}>
              <Ionicons name="refresh" size={14} color={C.text} />
            </SpinningIcon>
            <Text style={styles.refreshBtnText}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Fleet KPI Cards ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingBottom: 4 }}
          style={{ marginBottom: 16 }}
        >
          <KpiCard
            label="Total"
            value={fleet?.totalDevices ?? 0}
            icon={<Ionicons name="battery-charging" size={18} color={C.blue} />}
            color={C.blue}
          />
          <KpiCard
            label="Online"
            value={fleet?.onlineDevices ?? 0}
            icon={<Ionicons name="wifi" size={18} color={C.green} />}
            color={C.green}
          />
          <KpiCard
            label="Warning"
            value={fleet?.warningDevices ?? 0}
            icon={
              <Ionicons name="warning-outline" size={18} color={C.yellow} />
            }
            color={C.yellow}
          />

          <KpiCard
            label="Critical Alerts"
            value={fleet?.criticalAlerts ?? 0}
            icon={
              <Ionicons name="alert-circle-outline" size={18} color={C.red} />
            }
            color={C.red}
          />

          <KpiCard
            label="Offline"
            value={fleet?.offlineDevices ?? 0}
            icon={
              <Ionicons name="cloud-offline-outline" size={18} color={C.sub} />
            }
            color={C.sub}
            sub={`${fleet?.fleetHealthScore ?? 0}% fleet health`}
          />
        </ScrollView>

        {/* ── Status Filters ── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: 8,
            alignItems: 'center',
            paddingBottom: 4,
          }}
          style={{ marginBottom: 14 }}
        >
          <Text style={styles.filterLabel}>Filter:</Text>
          {STATUS_ORDER.map(s => (
            <StatusChip
              key={s}
              status={s}
              active={statusFilter.has(s)}
              count={allDevices.filter(d => d.status === s).length}
              onPress={() => toggleStatus(s)}
            />
          ))}
          <TouchableOpacity
            onPress={() => setStatusFilter(new Set(STATUS_ORDER))}
            style={styles.showAllBtn}
          >
            <Text style={styles.showAllText}>Show All</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* ── Map ── */}
        <View style={styles.mapCard}>
          <MapView
            ref={mapRef}
            provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
            style={styles.map}
            initialRegion={{
              latitude: 20.5937,
              longitude: 78.9629,
              latitudeDelta: 20,
              longitudeDelta: 20,
            }}
            customMapStyle={[]}
          >
            {visibleMapDevices.map(d => {
              const color = STATUS_COLOR[d.status] ?? C.sub;
              const detail = allDevices.find(a => a.id === d.id);
              return (
                <Marker
                  key={d.id}
                  coordinate={{ latitude: d.latitude, longitude: d.longitude }}
                  onPress={() => {
                    const merged = { ...d, ...(detail ?? {}) };
                    setSelectedDevice(merged as any);
                  }}
                >
                  <View
                    style={[
                      styles.markerDot,
                      {
                        backgroundColor: color,
                        borderColor: d.status === 'ONLINE' ? '#fff' : color,
                      },
                    ]}
                  >
                    <Text style={styles.markerText}>
                      {d.latestSoc != null
                        ? Math.round(d.latestSoc) + '%'
                        : '?'}
                    </Text>
                  </View>

                  <Callout tooltip>
                    <View style={styles.calloutBox}>
                      <Text style={styles.calloutTitle}>{d.deviceName}</Text>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          marginBottom: 8,
                        }}
                      >
                        <View
                          style={[styles.dot8, { backgroundColor: color }]}
                        />
                        <Text style={[styles.calloutStatus, { color }]}>
                          {d.status}
                        </Text>
                      </View>
                      <View style={styles.calloutGrid}>
                        <View style={styles.calloutCell}>
                          <Text style={styles.calloutCellLabel}>SOC</Text>
                          <Text
                            style={[
                              styles.calloutCellValue,
                              { color: C.green },
                            ]}
                          >
                            {d.latestSoc != null
                              ? d.latestSoc.toFixed(1) + '%'
                              : '—'}
                          </Text>
                        </View>
                        <View style={styles.calloutCell}>
                          <Text style={styles.calloutCellLabel}>Voltage</Text>
                          <Text
                            style={[styles.calloutCellValue, { color: C.blue }]}
                          >
                            {detail ? detail.voltage.toFixed(1) + 'V' : '—'}
                          </Text>
                        </View>
                        <View style={styles.calloutCell}>
                          <Text style={styles.calloutCellLabel}>
                            Temperature
                          </Text>
                          <Text
                            style={[
                              styles.calloutCellValue,
                              {
                                color:
                                  detail && detail.temperature > 45
                                    ? C.red
                                    : C.text,
                              },
                            ]}
                          >
                            {detail
                              ? detail.temperature.toFixed(1) + '°C'
                              : '—'}
                          </Text>
                        </View>
                        <View style={styles.calloutCell}>
                          <Text style={styles.calloutCellLabel}>Health</Text>
                          <Text
                            style={[
                              styles.calloutCellValue,
                              {
                                color: detail
                                  ? healthColor(detail.healthScore)
                                  : C.sub,
                              },
                            ]}
                          >
                            {detail ? detail.healthScore + '/100' : '—'}
                          </Text>
                        </View>
                      </View>
                      {d.locationName ? (
                        <Text style={styles.calloutLocation}>
                          📍 {d.locationName}
                        </Text>
                      ) : null}
                      {detail ? (
                        <Text style={styles.calloutLastSeen}>
                          Last seen: {timeAgo(detail.lastSeen)}
                        </Text>
                      ) : null}
                    </View>
                  </Callout>
                </Marker>
              );
            })}
          </MapView>

          {visibleMapDevices.length === 0 && (
            <View style={styles.mapEmptyOverlay} pointerEvents="none">
              <Ionicons name="map" size={32} color={C.dim} />
              <Text style={styles.mapEmptyText}>
                No devices match the current filter
              </Text>
            </View>
          )}

          {/* Legend */}
          <View style={styles.legend}>
            <Text style={styles.legendTitle}>Legend</Text>
            {[
              { label: 'Online', color: C.green },
              { label: 'Warning', color: C.yellow },
              { label: 'Critical', color: C.red },
              { label: 'Offline', color: C.sub },
            ].map(({ label, color }) => (
              <View key={label} style={styles.legendRow}>
                <View
                  style={[
                    styles.dot10,
                    { backgroundColor: color, width: 10, height: 10 },
                  ]}
                />
                <Text style={styles.legendText}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Selected Device Detail Panel ── */}
        {selectedDevice && (
          <DeviceDetailPanel
            device={selectedDevice}
            onClose={() => setSelectedDevice(null)}
          />
        )}

        {/* ── Search ── */}
        <View style={styles.searchWrap}>
          <Ionicons
            name="search"
            size={13}
            color={C.sub}
            style={{ position: 'absolute', left: 10, top: 12, zIndex: 1 }}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search devices…"
            placeholderTextColor={C.sub}
            style={styles.searchInput}
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              style={styles.searchClear}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={12} color={C.sub} />
            </TouchableOpacity>
          )}
        </View>

        {/* ── Device List ── */}
        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <Ionicons name="map" size={13} color={C.blue} />
            <Text style={styles.panelTitle}>Device List</Text>
            <Text style={styles.panelCount}>{filteredList.length} shown</Text>
          </View>
          {filteredList.length === 0 ? (
            <Text style={styles.emptyText}>No devices match</Text>
          ) : (
            <FlatList
              data={filteredList}
              keyExtractor={d => d.id}
              scrollEnabled={false}
              renderItem={({ item: d }) => {
                const mapD = mapDevices.find(m => m.id === d.id);
                const isSelected = selectedDevice?.id === d.id;
                return (
                  <TouchableOpacity
                    onPress={() =>
                      mapD ? flyTo(mapD) : setSelectedDevice(d as any)
                    }
                    style={[
                      styles.listRow,
                      isSelected && { backgroundColor: C.blue + '10' },
                    ]}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 8,
                        flexShrink: 1,
                      }}
                    >
                      <View
                        style={[
                          styles.dot9,
                          { backgroundColor: STATUS_COLOR[d.status] ?? C.sub },
                        ]}
                      />
                      <View style={{ flexShrink: 1 }}>
                        <Text style={styles.listRowName} numberOfLines={1}>
                          {d.name}
                        </Text>
                        <Text style={styles.listRowSub}>
                          {mapD?.locationName ?? 'No GPS'} · SOC: {d.soc}%
                        </Text>
                      </View>
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {!mapD && (
                        <View style={styles.noGpsBadge}>
                          <Text style={styles.noGpsBadgeText}>NO GPS</Text>
                        </View>
                      )}
                      <Ionicons name="chevron-right" size={13} color={C.dim} />
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>

        {/* ── Critical Devices ── */}
        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <Ionicons name="warning-outline" size={13} color={C.yellow} />
            <Text style={styles.panelTitle}>Needs Attention</Text>
            {criticalDevices.length > 0 && (
              <View style={styles.criticalBadge}>
                <Text style={styles.criticalBadgeText}>
                  {criticalDevices.length}
                </Text>
              </View>
            )}
          </View>
          {criticalDevices.length === 0 ? (
            <View style={{ padding: 16, alignItems: 'center' }}>
              <Ionicons
                name="checkmark-circle"
                size={22}
                color={C.green}
                style={{ marginBottom: 6 }}
              />
              <Text style={{ color: C.green, fontSize: 12 }}>
                All devices healthy
              </Text>
            </View>
          ) : (
            <FlatList
              data={criticalDevices}
              keyExtractor={d => d.id}
              scrollEnabled={false}
              renderItem={({ item: d }) => {
                const issues: string[] = [];
                if (d.soc < 15) issues.push('Low SOC');
                if (d.temperature > 45) issues.push('High Temp');
                if (d.status === 'WARNING') issues.push('Warning');
                if (d.activeAlerts > 0)
                  issues.push(
                    `${d.activeAlerts} Alert${d.activeAlerts > 1 ? 's' : ''}`,
                  );
                if (d.healthScore < 60) issues.push('Poor Health');
                const mapD = mapDevices.find(m => m.id === d.id);
                return (
                  <TouchableOpacity
                    onPress={() =>
                      mapD ? flyTo(mapD) : setSelectedDevice(d as any)
                    }
                    style={styles.criticalRow}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={styles.criticalName}>{d.name}</Text>
                      <Text
                        style={[
                          styles.criticalScore,
                          { color: healthColor(d.healthScore) },
                        ]}
                      >
                        {d.healthScore}
                      </Text>
                    </View>
                    <View
                      style={{
                        flexDirection: 'row',
                        gap: 4,
                        marginTop: 4,
                        flexWrap: 'wrap',
                      }}
                    >
                      {issues.map(iss => (
                        <View key={iss} style={styles.issueTag}>
                          <Text style={styles.issueTagText}>{iss}</Text>
                        </View>
                      ))}
                    </View>
                  </TouchableOpacity>
                );
              }}
            />
          )}
        </View>

        {/* ── Full Device List (mobile: card list instead of table) ── */}
        <View style={styles.panelCard}>
          <View style={styles.panelHeader}>
            <Ionicons name="map" size={14} color={C.blue} />
            <Text style={styles.panelTitle}>All Devices</Text>
            <Text style={styles.panelCount}>{allDevices.length} total</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View>
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headerCell, { width: 160 }]}>Device</Text>
                <Text style={[styles.headerCell, { width: 180 }]}>
                  Location
                </Text>
                <Text style={[styles.headerCell, { width: 90 }]}>Status</Text>
                <Text style={[styles.headerCell, { width: 70 }]}>SOC</Text>
                <Text style={[styles.headerCell, { width: 90 }]}>Voltage</Text>
                <Text style={[styles.headerCell, { width: 90 }]}>Temp</Text>
                <Text style={[styles.headerCell, { width: 80 }]}>Health</Text>
                <Text style={[styles.headerCell, { width: 70 }]}>Alerts</Text>
                <Text style={[styles.headerCell, { width: 100 }]}>
                  Last Seen
                </Text>
              </View>
              {allDevices.slice(0, 50).map(d => {
                const mapD = mapDevices.find(m => m.id === d.id);
                const color = STATUS_COLOR[d.status] ?? C.sub;

                {
                  allDevices.length > 50 && (
                    <Text
                      style={{
                        color: C.sub,
                        textAlign: 'center',
                        paddingVertical: 12,
                        fontSize: 12,
                      }}
                    >
                      Showing 50 of {allDevices.length} devices
                    </Text>
                  );
                }
                return (
                  <TouchableOpacity
                    key={d.id}
                    onPress={() =>
                      mapD ? flyTo(mapD) : setSelectedDevice(d as any)
                    }
                    style={styles.tableDataRow}
                  >
                    {/* Device */}
                    <View style={{ width: 160 }}>
                      <Text style={styles.tableCell}>{d.name}</Text>
                      <Text
                        style={{
                          color: C.sub,
                          fontSize: 11,
                          marginTop: 2,
                          marginLeft: 6,
                        }}
                      >
                        {d.type}
                      </Text>
                    </View>

                    {/* Location */}
                    <View
                      style={{
                        width: 180,
                        flexDirection: 'row',
                        alignItems: 'center',
                      }}
                    >
                      {mapD?.locationName ? (
                        <>
                          <Ionicons
                            name="location"
                            size={11}
                            color={C.sub}
                            style={{ marginRight: 4, marginLeft: 6 }}
                          />
                          <Text style={styles.tableCell} numberOfLines={1}>
                            {mapD.locationName}
                          </Text>
                        </>
                      ) : (
                        <Text style={[styles.tableCell, { color: C.dim }]}>
                          No GPS
                        </Text>
                      )}
                    </View>

                    {/* Status */}
                    <View
                      style={{
                        width: 90,
                        flexDirection: 'row',
                        alignItems: 'center',
                        backgroundColor: color + '15',
                        borderRadius: 5,
                        paddingHorizontal: 6,
                        paddingVertical: 3,
                        alignSelf: 'center',
                      }}
                    >
                      <View
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: color,
                          marginRight: 5,
                        }}
                      />
                      <Text
                        style={{
                          color,
                          fontSize: 11,
                          fontWeight: '700',
                        }}
                      >
                        {d.status}
                      </Text>
                    </View>

                    {/* SOC */}
                    <Text
                      style={[
                        styles.tableCell,
                        {
                          width: 70,
                          color:
                            d.soc < 20
                              ? C.red
                              : d.soc < 40
                              ? C.yellow
                              : C.green,
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {d.soc}%
                    </Text>

                    {/* Voltage */}
                    <Text
                      style={[
                        styles.tableCell,
                        {
                          width: 90,
                          color: C.blue,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {d.voltage.toFixed(1)}V
                    </Text>

                    {/* Temperature */}
                    <Text
                      style={[
                        styles.tableCell,
                        {
                          width: 90,
                          color: d.temperature > 45 ? C.red : C.text,
                          fontWeight: '600',
                        },
                      ]}
                    >
                      {d.temperature.toFixed(1)}°C
                    </Text>

                    {/* Health */}
                    <View style={{ width: 80, flexDirection: 'row' }}>
                      <Text
                        style={{
                          color: healthColor(d.healthScore),
                          fontWeight: '700',
                        }}
                      >
                        {d.healthScore}
                      </Text>
                      <Text style={{ color: C.sub }}>/100</Text>
                    </View>

                    {/* Alerts */}
                    <View
                      style={{
                        width: 70,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {d.activeAlerts > 0 ? (
                        <View
                          style={{
                            backgroundColor: C.red + '20',
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                            borderRadius: 5,
                          }}
                        >
                          <Text
                            style={{
                              color: C.red,
                              fontWeight: '700',
                              fontSize: 12,
                            }}
                          >
                            {d.activeAlerts}
                          </Text>
                        </View>
                      ) : (
                        <Ionicons
                          name="checkmark-circle"
                          size={16}
                          color={C.green}
                        />
                      )}
                    </View>

                    {/* Last Seen */}
                    <Text
                      style={[
                        styles.tableCell,
                        {
                          width: 100,
                          color: C.sub,
                        },
                      ]}
                    >
                      {timeAgo(d.lastSeen)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ─────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  scrollContent: { padding: 16, paddingBottom: 40 },

  loadingWrap: {
    flex: 1,
    backgroundColor: C.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: { color: C.sub, fontSize: 14, marginTop: 8 },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  headerTitle: { color: C.text, fontSize: 20, fontWeight: '700' },
  headerSub: { color: C.sub, fontSize: 12, marginTop: 3 },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
  },
  refreshBtnText: { color: C.text, fontSize: 13 },

  kpiCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 150,
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
  },
  kpiIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    color: C.sub,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  kpiValue: { fontSize: 22, fontWeight: '700', marginTop: 1 },
  kpiSub: { color: C.sub, fontSize: 11, marginTop: 2 },

  filterLabel: { color: C.sub, fontSize: 12, fontWeight: '600' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipDot: { width: 7, height: 7, borderRadius: 4 },
  chipText: { fontSize: 12, fontWeight: '600' },
  chipCount: { fontSize: 10, opacity: 0.7 },
  showAllBtn: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  showAllText: { color: C.sub, fontSize: 11 },

  mapCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: C.border,
    elevation: 2,
    height: 380,
  },
  map: { width: '100%', height: '100%' },
  markerDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 10,
  },
  calloutBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    minWidth: 210,
    borderWidth: 1,
    borderColor: C.border,
  },
  calloutTitle: {
    color: C.text,
    fontWeight: '700',
    fontSize: 14,
    marginBottom: 6,
  },
  calloutStatus: { fontWeight: '700', fontSize: 12 },
  calloutGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  calloutCell: {
    backgroundColor: C.card2,
    padding: 6,
    borderRadius: 6,
    width: '47%',
  },
  calloutCellLabel: { color: C.sub, fontSize: 10 },
  calloutCellValue: { fontWeight: '700', fontSize: 13 },
  calloutLocation: { marginTop: 8, color: C.sub, fontSize: 11 },
  calloutLastSeen: { marginTop: 6, color: C.sub, fontSize: 11 },

  mapEmptyOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  mapEmptyText: { color: C.sub, fontSize: 13 },

  legend: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  legendTitle: {
    color: C.sub,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  legendText: { color: C.text, fontSize: 11 },

  detailPanel: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 16,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailName: { color: C.text, fontWeight: '700', fontSize: 15, flexShrink: 1 },
  detailLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  detailLocationText: { color: C.sub, fontSize: 12 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metricCell: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    width: '31%',
  },
  metricLabel: { color: C.sub, fontSize: 11 },
  metricValue: { fontSize: 16, fontWeight: '700' },
  detailMetaRow: { marginTop: 12, gap: 4 },
  detailMetaText: { color: C.sub, fontSize: 12 },
  detailMetaStrong: { color: C.text, fontWeight: '700' },

  searchWrap: { position: 'relative', marginBottom: 12 },
  searchInput: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 10,
    paddingLeft: 32,
    paddingRight: 32,
    paddingVertical: 10,
    color: C.text,
  },
  searchClear: { position: 'absolute', right: 8, top: 10 },

  panelCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    marginBottom: 16,
  },
  panelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  panelTitle: { color: C.text, fontWeight: '700', fontSize: 13 },
  panelCount: { color: C.sub, fontSize: 11, marginLeft: 'auto' },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  headerCell: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    color: C.text,
    fontWeight: '700',
    fontSize: 12,
  },

  tableDataRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    alignItems: 'center',
  },

  tableCell: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    color: C.text,
    fontSize: 12,
  },
  emptyText: {
    color: C.sub,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 24,
  },

  listRow: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listRowName: { color: C.text, fontSize: 12, fontWeight: '600' },
  listRowSub: { color: C.sub, fontSize: 10, marginTop: 1 },
  noGpsBadge: {
    backgroundColor: C.dim + '30',
    paddingVertical: 1,
    paddingHorizontal: 5,
    borderRadius: 3,
  },
  noGpsBadgeText: { fontSize: 9, color: C.dim },

  criticalBadge: {
    marginLeft: 'auto',
    backgroundColor: C.yellow,
    paddingVertical: 1,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  criticalBadgeText: { color: '#000', fontSize: 10, fontWeight: '700' },
  criticalRow: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  criticalName: { color: C.text, fontSize: 12, fontWeight: '600' },
  criticalScore: { fontSize: 12, fontWeight: '700' },
  issueTag: {
    backgroundColor: C.red + '15',
    paddingVertical: 1,
    paddingHorizontal: 5,
    borderRadius: 3,
  },
  issueTagText: { color: C.red, fontSize: 9, fontWeight: '700' },

  tableRow: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    gap: 6,
  },
  tableRowName: { color: C.text, fontWeight: '600', fontSize: 13 },
  tableRowType: { color: C.sub, fontSize: 11 },
  tableMetricsRow: { flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
  tableMetric: { color: C.sub, fontSize: 12 },
  tableFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  tableFooterText: { color: C.sub, fontSize: 11 },
  alertBadge: {
    backgroundColor: C.red + '20',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 5,
  },
  alertBadgeText: { color: C.red, fontWeight: '700', fontSize: 12 },
  moreText: {
    color: C.sub,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 12,
  },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 5,
  },
  statusPillText: { fontWeight: '700', fontSize: 11 },

  dot6: { width: 6, height: 6, borderRadius: 3 },
  dot8: { width: 8, height: 8, borderRadius: 4 },
  dot9: { width: 9, height: 9, borderRadius: 4.5 },
  dot10: { width: 10, height: 10, borderRadius: 5 },
});
