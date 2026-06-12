import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';

import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';
import { getDeviceById } from '../../../api/devices';

type AdminDeviceDetailsRouteProp = RouteProp<
  { AdminDeviceDetails: { id: string } },
  'AdminDeviceDetails'
>;

const StatCard = ({ title, value, unit }: any) => (
  <View style={styles.statCard}>
    <Text style={styles.statTitle}>{title}</Text>

    <Text style={styles.statValue}>
      {value}
      {unit}
    </Text>
  </View>
);

const InfoRow = ({ label, value }: any) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>

    <Text style={styles.infoValue}>{value || '--'}</Text>
  </View>
);

const AdminDeviceDetailsScreen = () => {
  const navigation = useNavigation<any>();

  const route = useRoute<AdminDeviceDetailsRouteProp>();

  const { id } = route.params || {};

  const [loading, setLoading] = useState(true);

  const [device, setDevice] = useState<any>(null);

  useEffect(() => {
    loadDevice();
  }, []);

  const loadDevice = async () => {
    if (!id) {
      console.log('Missing device id');
      setLoading(false);
      return;
    }

    try {
      const res = await getDeviceById(id);

      setDevice(res.data || res);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  if (!device) {
    return (
      <View style={styles.loader}>
        <Text style={styles.infoValue}>Device not found.</Text>
      </View>
    );
  }

  const telemetry = device?.telemetry?.[0] || {};

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.topHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={22} color="#111827" />
        </TouchableOpacity>

        <Text style={styles.pageTitle}>Device Details</Text>
      </View>
      {/* HEADER */}

      <View style={styles.headerCard}>
        <View>
          <View style={styles.headerRow}>
            <Text style={styles.deviceName}>{device?.deviceName}</Text>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    device?.status === 'ONLINE' ? '#D4F8E8' : '#FFE5E5',
                },
              ]}
            >
              <Text
                style={{
                  color: device?.status === 'ONLINE' ? '#00A651' : '#FF5252',
                  fontWeight: '700',
                }}
              >
                {device?.status}
              </Text>
            </View>
          </View>

          <Text style={styles.subText}>
            Device ID:
            {device?.id}
          </Text>

          <Text style={styles.subText}>
            Owner:
            {device?.user?.fullName || 'Unassigned'}
          </Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.editBtn}>
            <Text style={styles.actionText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteBtn}>
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* SUMMARY */}

      <View style={styles.grid}>
        <StatCard title="SOC" value={telemetry?.soc ?? '--'} unit="%" />

        <StatCard
          title="Voltage"
          value={telemetry?.voltage ?? '--'}
          unit=" V"
        />

        <StatCard
          title="Temperature"
          value={telemetry?.temperature ?? '--'}
          unit=" °C"
        />

        <StatCard title="Capacity" value={device?.capacity ?? 0} unit=" kWh" />
      </View>

      {/* DEVICE INFO */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Device Information</Text>

        <InfoRow label="Device Name" value={device?.deviceName} />

        <InfoRow label="Device ID" value={device?.id} />

        <InfoRow label="Serial Number" value={device?.serialNumber} />

        <InfoRow label="Status" value={device?.status} />
      </View>

      {/* CONFIG */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Assignment & Configuration</Text>

        <InfoRow label="Assigned User" value={device?.user?.fullName} />

        <InfoRow
          label="Battery Type"
          value={device?.registration?.batteryType}
        />

        <InfoRow
          label="Data Subscription"
          value={device?.registration?.dataSubscription}
        />

        <InfoRow label="Capacity" value={`${device?.capacity || 0} kWh`} />
      </View>

      {/* LIVE TELEMETRY */}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Live Telemetry</Text>

        <View style={styles.grid}>
          <StatCard title="SOC" value={telemetry?.soc ?? '--'} unit="%" />

          <StatCard
            title="Voltage"
            value={telemetry?.voltage ?? '--'}
            unit=" V"
          />

          <StatCard
            title="Temperature"
            value={telemetry?.temperature ?? '--'}
            unit=" °C"
          />

          <StatCard
            title="Current"
            value={telemetry?.current ?? '--'}
            unit=" A"
          />

          <StatCard title="Power" value={telemetry?.power ?? '--'} unit=" W" />
        </View>

        <Text style={styles.lastUpdated}>
          Last Updated: {telemetry?.createdAt || '--'}
        </Text>
      </View>
    </ScrollView>
  );
};

export default AdminDeviceDetailsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7FB',
    padding: 16,
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  headerCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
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

  pageTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },

  deviceName: {
    fontSize: 24,
    fontWeight: '700',
    marginRight: 10,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },

  subText: {
    color: '#666',
    marginTop: 6,
  },

  actionRow: {
    flexDirection: 'row',
    marginTop: 15,
  },

  editBtn: {
    backgroundColor: '#2F6BFF',
    padding: 10,
    borderRadius: 8,
    marginRight: 10,
  },

  deleteBtn: {
    backgroundColor: '#FF5252',
    padding: 10,
    borderRadius: 8,
  },

  actionText: {
    color: '#FFF',
    fontWeight: '700',
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  statCard: {
    width: '48%',
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },

  statTitle: {
    color: '#666',
  },

  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 10,
  },

  section: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },

  infoLabel: {
    color: '#666',
  },

  infoValue: {
    fontWeight: '600',
  },

  lastUpdated: {
    marginTop: 15,
    color: '#666',
  },
});
