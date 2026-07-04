import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  FlatList,
  ActivityIndicator,
  Animated,
  Easing,
  Linking,
  Dimensions,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import Ionicons from 'react-native-vector-icons/Ionicons';
import api from '../../api/client';
import { getMyDevices } from '../../api/devices';
import { getUserAlertReport } from '../../api/reportService';

// ─── Constants ────────────────────────────────────────────────────────────────

const C = {
  green: '#16A34A',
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
  ONLINE: '#22C55E',
  OFFLINE: '#9CA3AF',
  WARNING: '#F59E0B',
  CRITICAL: '#EF4444',
  MAINTENANCE: '#F97316',
};

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: '#EF4444',
  WARNING: '#F59E0B',
  INFO: '#2563EB',
};

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso?: string | null): string {
  if (!iso) return 'Never';
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 10) return 'Just now';
  if (s < 60) return `${Math.round(s)}s ago`;
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  return `${Math.round(s / 3600)}h ago`;
}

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

function healthColor(s: number) {
  if (s >= 80) return C.green;
  if (s >= 60) return C.yellow;
  return C.red;
}

function socColor(soc: number) {
  if (soc >= 50) return C.green;
  if (soc >= 20) return C.yellow;
  return C.red;
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatBadge({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.statBadge}>
      <View style={[styles.statIconWrap, { backgroundColor: `${color}18` }]}>
        {icon}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={[styles.statValue, { color }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

function Pulse({ color }: { color: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.4)).current;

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
    <View
      style={{
        width: 10,
        height: 10,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: color,
          opacity,
          transform: [{ scale }],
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

function NoGPS() {
  return (
    <View style={styles.noGpsWrap}>
      <Ionicons name="location-outline" size={48} color={C.dim} />
      <Text style={styles.noGpsTitle}>No GPS Coordinates</Text>
      <Text style={styles.noGpsSub}>
        This device does not have GPS coordinates configured. Contact your
        administrator to enable location tracking.
      </Text>
    </View>
  );
}

function MapMarkerIcon({ color, soc }: { color: string; soc: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(scale, {
          toValue: 2.2,
          duration: 2000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 2000,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scale, opacity]);

  return (
    <View style={styles.markerWrap}>
      <Animated.View
        style={[
          styles.markerPulse,
          { backgroundColor: color, opacity, transform: [{ scale }] },
        ]}
      />
      <View
        style={[
          styles.markerCore,
          { backgroundColor: color, shadowColor: color },
        ]}
      >
        <Text style={styles.markerText}>{soc}</Text>
      </View>
    </View>
  );
}

// ─── Main Screen ────────────────────────────────────────────────────────────────

export default function MapScreen() {
  const mapRef = useRef<MapView>(null);

  const [devices, setDevices] = useState<any[]>([]);
  const [selectedReg, setSelectedReg] = useState<any>(null);
  const [live, setLive] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // ── Derived values ────────────────────────────────────────────────────────

  const device = selectedReg?.device;
  const deviceId = selectedReg?.deviceId;
  const status = device?.status ?? 'OFFLINE';
  const lat: number | null = device?.latitude ?? null;
  const lng: number | null = device?.longitude ?? null;
  const locationName: string | null = device?.locationName ?? null;
  const score = live
    ? healthScore(live.soc ?? 0, live.temperature ?? 0, status)
    : 0;

  // ── Fly to marker when it changes ─────────────────────────────────────────

  useEffect(() => {
    if (lat === null || lng === null || !mapRef.current) return;
    const region: Region = {
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.08,
      longitudeDelta: 0.08,
    };
    mapRef.current.animateToRegion(region, 800);
  }, [lat, lng]);

  // ── Load devices ──────────────────────────────────────────────────────────

  useEffect(() => {
    getMyDevices()
      .then((res: any) => {
        const list: any[] = Array.isArray(res?.data) ? res.data : [];
        setDevices(list);
        if (list.length > 0) setSelectedReg(list[0]);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // ── Fetch telemetry + alerts ───────────────────────────────────────────────

  const fetchLive = useCallback(async (id: string, showRefreshing = false) => {
    if (!id) return;
    if (showRefreshing) setRefreshing(true);
    try {
      const [telRes, alertRes] = await Promise.allSettled([
        api.get(`/telemetry/${id}/latest`),
        api.get(`/alerts/user-report`, { params: { deviceId: id } }),
      ]);
      if (telRes.status === 'fulfilled' && (telRes.value as any)?.data) {
        setLive((telRes.value as any).data);
      }
      if (alertRes.status === 'fulfilled') {
        const data = (alertRes.value as any)?.data;
        setAlerts(
          (data?.alerts ?? []).filter((a: any) => !a.isResolved).slice(0, 10),
        );
      }
    } finally {
      setRefreshing(false);
      setLastRefresh(new Date());
    }
  }, []);

  useEffect(() => {
    if (deviceId) fetchLive(deviceId);
  }, [deviceId, fetchLive]);

  useEffect(() => {
    if (!deviceId) return;
    const id = setInterval(() => fetchLive(deviceId), 30_000);
    return () => clearInterval(id);
  }, [deviceId, fetchLive]);

  // ── Switch device ─────────────────────────────────────────────────────────

  const switchDevice = (reg: any) => {
    setSelectedReg(reg);
    setLive(null);
    setAlerts([]);
    setDropdownOpen(false);
  };

  const openInGoogleMaps = () => {
    if (lat === null || lng === null) return;
    Linking.openURL(`https://www.google.com/maps?q=${lat},${lng}`);
  };

  const centerMap = () => {
    if (lat === null || lng === null || !mapRef.current) return;
    mapRef.current.animateToRegion(
      {
        latitude: lat,
        longitude: lng,
        latitudeDelta: 0.03,
        longitudeDelta: 0.03,
      },
      800,
    );
  };

  // ── Loading / empty states ──────────────────────────────────────────────────

  if (loading) {
    return (
      <View style={styles.centerScreen}>
        <ActivityIndicator size="large" color={C.blue} />
        <Text style={{ color: C.sub, fontSize: 14, marginTop: 12 }}>
          Loading your map…
        </Text>
      </View>
    );
  }

  if (devices.length === 0) {
    return (
      <View style={styles.centerScreen}>
        <Ionicons name="battery" size={48} color={C.dim} />
        <Text
          style={{
            color: C.text,
            fontSize: 16,
            fontWeight: '600',
            marginTop: 12,
          }}
        >
          No device assigned
        </Text>
        <Text style={{ color: C.sub, fontSize: 13, marginTop: 4 }}>
          Contact your administrator to assign a battery device.
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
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
            <Pulse color={STATUS_COLOR[status] ?? C.sub} />
            <View style={{ flexShrink: 1, marginLeft: 8 }}>
              <Text style={styles.h1}>My Device Map</Text>
              <Text style={styles.subText} numberOfLines={1}>
                {lat !== null
                  ? `📍 ${
                      locationName ?? `${lat.toFixed(4)}, ${lng!.toFixed(4)}`
                    }`
                  : 'No GPS location available'}{' '}
                · Updated {timeAgo(lastRefresh.toISOString())}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Controls row ── */}
        <View style={styles.controlsRow}>
          {devices.length > 1 && (
            <TouchableOpacity
              style={styles.pillBtn}
              onPress={() => setDropdownOpen(true)}
            >
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: STATUS_COLOR[status] ?? C.sub,
                }}
              />
              <Text style={styles.pillBtnText} numberOfLines={1}>
                {selectedReg?.deviceName ?? 'Select'}
              </Text>
              <Ionicons name="chevron-down" size={13} color={C.sub} />
            </TouchableOpacity>
          )}

          {lat !== null && (
            <TouchableOpacity style={styles.pillBtnOutline} onPress={centerMap}>
              <Ionicons name="navigation" size={13} color={C.blue} />
              <Text style={[styles.pillBtnText, { color: C.blue }]}>
                Center
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.pillBtn}
            disabled={refreshing || !deviceId}
            onPress={() => fetchLive(deviceId, true)}
          >
            <Ionicons name="refresh" size={14} color={C.text} />
            <Text style={styles.pillBtnText}>
              {refreshing ? 'Refreshing…' : 'Refresh'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Device selector modal ── */}
        <Modal visible={dropdownOpen} transparent animationType="fade">
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setDropdownOpen(false)}
          >
            <View style={styles.modalCard}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Device</Text>
                <TouchableOpacity onPress={() => setDropdownOpen(false)}>
                  <Ionicons name="close" size={18} color={C.sub} />
                </TouchableOpacity>
              </View>
              <FlatList
                data={devices}
                keyExtractor={item => item.deviceId}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.modalRow}
                    onPress={() => switchDevice(item)}
                  >
                    <View
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 4,
                        backgroundColor:
                          STATUS_COLOR[item.device?.status ?? 'OFFLINE'] ??
                          C.sub,
                        marginRight: 8,
                      }}
                    />
                    <Text
                      style={{
                        color: item.deviceId === deviceId ? C.green : C.text,
                        fontSize: 14,
                      }}
                    >
                      {item.deviceName}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </TouchableOpacity>
        </Modal>

        {/* ── Status strip ── */}
        <View style={styles.statGrid}>
          <StatBadge
            icon={
              <Ionicons
                name="battery-half"
                size={18}
                color={live?.soc != null ? socColor(live.soc) : C.sub}
              />
            }
            label="State of Charge"
            value={live?.soc != null ? `${live.soc.toFixed(1)}%` : '—'}
            color={live?.soc != null ? socColor(live.soc) : C.sub}
          />
          <StatBadge
            icon={
              status === 'ONLINE' ? (
                <Ionicons
                  name="wifi"
                  size={18}
                  color={STATUS_COLOR[status] ?? C.sub}
                />
              ) : (
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color={STATUS_COLOR[status] ?? C.sub}
                />
              )
            }
            label="Status"
            value={status}
            color={STATUS_COLOR[status] ?? C.sub}
          />
          <StatBadge
            icon={
              <Ionicons name="pulse" size={18} color={healthColor(score)} />
            }
            label="Health Score"
            value={`${score}/100`}
            color={healthColor(score)}
          />
          <StatBadge
            icon={<Ionicons name="time" size={18} color={C.blue} />}
            label="Last Updated"
            value={timeAgo(live?.recordedAt)}
            color={C.blue}
          />
        </View>

        {/* ── Map ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="map" size={14} color={C.blue} />
            <Text style={styles.cardHeaderText}>Live Location</Text>
          </View>

          <View style={{ height: 320, width: '100%' }}>
            {lat !== null && lng !== null ? (
              <MapView
                ref={mapRef}
                provider={PROVIDER_DEFAULT}
                style={{ flex: 1 }}
                initialRegion={{
                  latitude: lat,
                  longitude: lng,
                  latitudeDelta: 0.08,
                  longitudeDelta: 0.08,
                }}
              >
                <Marker
                  coordinate={{ latitude: lat, longitude: lng }}
                  anchor={{ x: 0.5, y: 0.5 }}
                >
                  <MapMarkerIcon
                    color={STATUS_COLOR[status] ?? C.sub}
                    soc={live?.soc != null ? `${Math.round(live.soc)}%` : '—'}
                  />
                </Marker>
              </MapView>
            ) : (
              <NoGPS />
            )}

            {lat !== null && lng !== null && (
              <View style={styles.coordBadge}>
                <Ionicons
                  name="map"
                  size={12}
                  color={STATUS_COLOR[status] ?? C.sub}
                />
                <View style={{ marginLeft: 6 }}>
                  <Text style={styles.coordTitle}>
                    {locationName ?? 'Location'}
                  </Text>
                  <Text style={styles.coordSub}>
                    {lat.toFixed(5)}, {lng.toFixed(5)}
                  </Text>
                </View>
              </View>
            )}

            {lat !== null && lng !== null && (
              <View style={styles.legendBadge}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                >
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: STATUS_COLOR[status] ?? C.sub,
                    }}
                  />
                  <Text
                    style={{
                      color: STATUS_COLOR[status] ?? C.sub,
                      fontSize: 12,
                      fontWeight: '700',
                    }}
                  >
                    {status}
                  </Text>
                </View>
                <Text style={{ color: C.sub, fontSize: 10, marginTop: 3 }}>
                  {selectedReg?.deviceName}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* ── Device Info ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle" size={14} color={C.blue} />
            <Text style={styles.cardHeaderText}>Device Information</Text>
          </View>
          <View style={{ paddingHorizontal: 16 }}>
            {[
              { label: 'Device Name', value: selectedReg?.deviceName },
              { label: 'Type', value: device?.deviceType },
              { label: 'Serial No.', value: device?.serialNumber },
              { label: 'Battery Type', value: selectedReg?.batteryType },
              {
                label: 'Capacity',
                value: device?.totalCapacityKWh
                  ? `${device.totalCapacityKWh} kWh`
                  : null,
              },
              { label: 'Status', value: status },
              { label: 'Location', value: locationName },
              {
                label: 'Coordinates',
                value:
                  lat !== null ? `${lat.toFixed(4)}, ${lng!.toFixed(4)}` : null,
              },
            ].map(({ label, value }) => (
              <View key={label} style={styles.infoRow}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text
                  style={[
                    styles.infoValue,
                    label === 'Status' && {
                      color: STATUS_COLOR[value ?? ''] ?? C.text,
                      fontWeight: '700',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {value ?? '—'}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Live Readings ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="pulse" size={14} color={C.green} />
            <Text style={styles.cardHeaderText}>Live Readings</Text>
            <Text style={styles.cardHeaderRight}>
              {timeAgo(live?.recordedAt)}
            </Text>
          </View>
          <View style={styles.readingsGrid}>
            {[
              {
                icon: <Ionicons name="speedometer" size={14} color={C.dim} />,
                label: 'SOC',
                value: live?.soc != null ? `${live.soc.toFixed(1)}%` : '—',
                color: live?.soc != null ? socColor(live.soc) : C.sub,
              },
              {
                icon: <Ionicons name="flash" size={14} color={C.dim} />,
                label: 'Voltage',
                value:
                  live?.voltage != null ? `${live.voltage.toFixed(2)} V` : '—',
                color: C.blue,
              },
              {
                icon: <Ionicons name="bulb" size={14} color={C.dim} />,
                label: 'Current',
                value:
                  live?.current != null ? `${live.current.toFixed(2)} A` : '—',
                color: C.yellow,
              },
              {
                icon: <Ionicons name="thermometer" size={14} color={C.dim} />,
                label: 'Temp',
                value:
                  live?.temperature != null
                    ? `${live.temperature.toFixed(1)} °C`
                    : '—',
                color: live?.temperature > 45 ? C.red : C.text,
              },
            ].map(({ icon, label, value, color }) => (
              <View key={label} style={styles.readingCell}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}
                >
                  {icon}
                  <Text style={styles.readingLabel}>{label}</Text>
                </View>
                <Text style={[styles.readingValue, { color }]}>{value}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── Active Alerts ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="alert" size={14} color={C.red} />
            <Text style={styles.cardHeaderText}>Active Alerts</Text>
            {alerts.length > 0 && (
              <View style={styles.alertCountBadge}>
                <Text style={styles.alertCountText}>{alerts.length}</Text>
              </View>
            )}
          </View>

          {alerts.length === 0 ? (
            <View style={{ alignItems: 'center', padding: 28, gap: 8 }}>
              <Ionicons name="alert" size={28} color={C.green} />
              <Text style={{ color: C.green, fontSize: 13, fontWeight: '600' }}>
                No Active Alerts
              </Text>
              <Text style={{ color: C.sub, fontSize: 12 }}>
                Battery operating normally
              </Text>
            </View>
          ) : (
            alerts.map(a => (
              <View
                key={a.id}
                style={[
                  styles.alertRow,
                  {
                    borderLeftColor: SEVERITY_COLOR[a.severity] ?? C.sub,
                    backgroundColor: `${SEVERITY_COLOR[a.severity]}15`,
                  },
                ]}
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
                      fontSize: 11,
                    }}
                  >
                    {a.severity}
                  </Text>
                  <Text style={{ color: C.sub, fontSize: 10 }}>
                    {timeAgo(a.createdAt)}
                  </Text>
                </View>
                <Text style={{ color: C.text, fontSize: 13, marginTop: 4 }}>
                  {a.message}
                </Text>
                <Text style={{ color: C.sub, fontSize: 11, marginTop: 2 }}>
                  {a.alertType}
                </Text>
                {locationName && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 3,
                      marginTop: 4,
                    }}
                  >
                    <Ionicons name="map" size={9} color={C.sub} />
                    <Text style={{ color: C.sub, fontSize: 10 }}>
                      {locationName}
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* ── Location Details ── */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="map" size={14} color={C.blue} />
            <Text style={styles.cardHeaderText}>Location Details</Text>
          </View>
          <View style={{ padding: 16 }}>
            {lat !== null ? (
              <View>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 16,
                  }}
                >
                  <View
                    style={[
                      styles.locIconWrap,
                      { backgroundColor: `${STATUS_COLOR[status] ?? C.sub}18` },
                    ]}
                  >
                    <Ionicons
                      name="map"
                      size={20}
                      color={STATUS_COLOR[status] ?? C.sub}
                    />
                  </View>
                  <View>
                    <Text
                      style={{ color: C.text, fontSize: 15, fontWeight: '700' }}
                    >
                      {locationName ?? 'Known Location'}
                    </Text>
                    <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }}>
                      GPS coordinates available
                    </Text>
                  </View>
                </View>

                {[
                  { label: 'Latitude', value: lat.toFixed(6) },
                  { label: 'Longitude', value: lng!.toFixed(6) },
                  { label: 'Location Name', value: locationName ?? 'Not set' },
                  { label: 'GPS Status', value: 'Active' },
                  {
                    label: 'Last Location Update',
                    value: timeAgo(live?.recordedAt),
                  },
                  { label: 'Device Status at Location', value: status },
                ].map(({ label, value }) => (
                  <View key={label} style={styles.infoRow}>
                    <Text style={styles.infoLabel}>{label}</Text>
                    <Text
                      style={[
                        styles.infoValue,
                        label === 'Device Status at Location' && {
                          color: STATUS_COLOR[value] ?? C.text,
                        },
                      ]}
                    >
                      {value}
                    </Text>
                  </View>
                ))}

                <TouchableOpacity
                  style={styles.mapsBtn}
                  onPress={openInGoogleMaps}
                >
                  <Ionicons name="map" size={14} color={C.blue} />
                  <Text style={styles.mapsBtnText}>Open in Google Maps</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View
                style={{ alignItems: 'center', paddingVertical: 20, gap: 8 }}
              >
                <Ionicons name="map" size={36} color={C.dim} />
                <Text
                  style={{ color: C.text, fontSize: 14, fontWeight: '600' }}
                >
                  No GPS Data
                </Text>
                <Text
                  style={{ color: C.sub, fontSize: 12, textAlign: 'center' }}
                >
                  Location tracking is not enabled for this device. Contact your
                  administrator to configure GPS coordinates.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  centerScreen: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  h1: { color: C.text, fontSize: 20, fontWeight: '700' },
  subText: { color: C.sub, fontSize: 12, marginTop: 2 },

  controlsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.card,
  },
  pillBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: 'transparent',
  },
  pillBtnText: { color: C.text, fontSize: 13, maxWidth: SCREEN_W * 0.35 },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    width: '80%',
    maxHeight: '60%',
    backgroundColor: C.card2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  modalTitle: { color: C.text, fontWeight: '700', fontSize: 14 },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    padding: 12,
    width: (SCREEN_W - 32 - 10) / 2,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    color: C.sub,
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  statValue: { fontSize: 18, fontWeight: '700', marginTop: 2 },

  card: {
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,

    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: {
      width: 0,
      height: 3,
    },
    elevation: 4,

    marginBottom: 16,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  cardHeaderText: { color: C.text, fontWeight: '700', fontSize: 13 },
  cardHeaderRight: { color: C.sub, fontSize: 11, marginLeft: 'auto' },

  markerWrap: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerPulse: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
  },
  markerCore: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  markerText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  coordBadge: {
    position: 'absolute',
    bottom: 12,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  coordTitle: { color: C.text, fontSize: 12, fontWeight: '600' },
  coordSub: { color: C.sub, fontSize: 10, marginTop: 1 },

  legendBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  infoLabel: { color: C.sub, fontSize: 12 },
  infoValue: {
    color: C.text,
    fontSize: 12,
    fontWeight: '500',
    flexShrink: 1,
    textAlign: 'right',
  },

  readingsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 14,
  },
  readingCell: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    width: (SCREEN_W - 32 - 28 - 8) / 2,
  },
  readingLabel: { color: C.sub, fontSize: 10, fontWeight: '600' },
  readingValue: { fontSize: 16, fontWeight: '700', marginTop: 4 },

  alertCountBadge: {
    marginLeft: 'auto',
    backgroundColor: C.red,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  alertCountText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  alertRow: {
    padding: 12,
    borderLeftWidth: 3,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },

  noGpsWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  noGpsTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  noGpsSub: { color: C.sub, fontSize: 13, textAlign: 'center' },

  locIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },

  mapsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  mapsBtnText: { color: C.blue, fontSize: 13, fontWeight: '600' },
});
