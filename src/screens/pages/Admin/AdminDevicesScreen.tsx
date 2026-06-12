import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';

import { Picker } from '@react-native-picker/picker';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Feather';

import { getDevices, registerDevice } from '../../../api/devices';

const AdminDevicesScreen = () => {
  const navigation = useNavigation<any>();

  const [loading, setLoading] = useState(true);
  const [devices, setDevices] = useState<any[]>([]);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [batteryTypeFilter, setBatteryTypeFilter] = useState('');
  const [assignmentFilter, setAssignmentFilter] = useState('');

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalDevices, setTotalDevices] = useState(0);

  const [showAddDevice, setShowAddDevice] = useState(false);

  const [deviceId, setDeviceId] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [dataSubscription, setDataSubscription] = useState('');
  const [batteryType, setBatteryType] = useState('');

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async (pageNumber = 1) => {
    try {
      setLoading(true);

      const res = await getDevices(pageNumber, 30);

      const data = res.devices || res.data || [];

      setDevices(data);
      setTotalPages(res.pagination?.totalPages || 1);
      setTotalDevices(res.pagination?.total || data.length);
      setPage(pageNumber);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDevice = async () => {
    try {
      if (
        !deviceId.trim() ||
        !deviceName.trim() ||
        !dataSubscription.trim() ||
        !batteryType.trim()
      ) {
        Alert.alert('Validation', 'Please fill all fields');
        return;
      }

      await registerDevice({
        deviceId,
        deviceName,
        dataSubscription,
        batteryType,
      });

      Alert.alert('Success', 'Device added successfully');

      setShowAddDevice(false);

      setDeviceId('');
      setDeviceName('');
      setDataSubscription('');
      setBatteryType('');

      loadDevices(page);
    } catch (error: any) {
      console.log(error);

      Alert.alert(
        'Error',
        error?.response?.data?.message || 'Failed to add device',
      );
    }
  };

  const onlineDevices = devices.filter(d => d.status === 'ONLINE').length;

  const offlineDevices = devices.filter(d => d.status === 'OFFLINE').length;

  const warningDevices = devices.filter(d => d.status === 'WARNING').length;

  const filteredDevices = devices.filter(device => {
    const searchMatch = device.deviceName
      ?.toLowerCase()
      .includes(search.toLowerCase());

    const statusMatch = !statusFilter || device.status === statusFilter;

    const batteryMatch =
      !batteryTypeFilter ||
      device.registration?.batteryType === batteryTypeFilter;

    const assignmentMatch =
      !assignmentFilter ||
      (assignmentFilter === 'ASSIGNED' ? !!device.user : !device.user);

    return searchMatch && statusMatch && batteryMatch && assignmentMatch;
  });

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Header */}

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={22} color="#111827" />
            </TouchableOpacity>

            <View>
              <Text style={styles.title}>Devices</Text>
              <Text style={styles.subtitle}>
                Manage and monitor battery devices
              </Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          style={styles.addButtonFull}
          onPress={() => setShowAddDevice(true)}
        >
          <Text style={styles.addButtonText}>+ Add Device</Text>
        </TouchableOpacity>
        {/* Count */}

        <View style={styles.rowBetween}>
          <Text style={styles.countText}>
            Showing {filteredDevices.length} device(s)
          </Text>

          <Text style={styles.countText}>Total : {totalDevices}</Text>
        </View>

        {/* Stats */}

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Total Devices</Text>
            <Text style={styles.statValue}>{totalDevices}</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Online Devices</Text>
            <Text style={[styles.statValue, { color: '#00E676' }]}>
              {onlineDevices}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Offline Devices</Text>
            <Text style={[styles.statValue, { color: '#FF5252' }]}>
              {offlineDevices}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Warnings</Text>
            <Text style={[styles.statValue, { color: '#FFB300' }]}>
              {warningDevices}
            </Text>
          </View>
        </View>

        {/* Search */}

        <TextInput
          style={styles.searchInput}
          placeholder="Search by device name..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />

        {/* Status */}

        <View style={styles.pickerBox}>
          <Picker selectedValue={statusFilter} onValueChange={setStatusFilter}>
            <Picker.Item label="All Status" value="" color="#999" />
            <Picker.Item label="ONLINE" value="ONLINE" color="#999" />
            <Picker.Item label="OFFLINE" value="OFFLINE" color="#999" />
            <Picker.Item label="WARNING" value="WARNING" color="#999" />
          </Picker>
        </View>

        {/* Battery */}

        <View style={styles.pickerBox}>
          <Picker
            selectedValue={batteryTypeFilter}
            onValueChange={setBatteryTypeFilter}
          >
            <Picker.Item label="All Battery Types" value="" color="#999" />
            <Picker.Item
              label="Lithium Iron"
              value="LITHIUM_IRON"
              color="#999"
            />
            <Picker.Item
              label="Lithium Iron Phosphate"
              value="LITHIUM_IRON_PHOSPHATE"
              color="#999"
            />
            <Picker.Item
              label="Nickel Metal Hydride"
              value="NICKEL_METAL_HYDRIDE"
              color="#999"
            />
            <Picker.Item
              label="Lead Acid Batteries"
              value="LEAD_ACID_BATTERIES"
              color="#999"
            />
          </Picker>
        </View>

        {/* Assignment */}

        <View style={styles.pickerBox}>
          <Picker
            selectedValue={assignmentFilter}
            onValueChange={setAssignmentFilter}
          >
            <Picker.Item label="All Devices" value="" color="#999" />
            <Picker.Item label="Assigned" value="ASSIGNED" color="#999" />
            <Picker.Item label="Unassigned" value="UNASSIGNED" color="#999" />
          </Picker>
        </View>

        {filteredDevices.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No Devices Found</Text>

            <Text style={styles.emptyText}>
              Register a battery device to start monitoring.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.tableContainer}>
              {/* Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.headerCell, { width: 170 }]}>Device</Text>
                <Text style={[styles.headerCell, { width: 100 }]}>Status</Text>
                <Text style={[styles.headerCell, { width: 180 }]}>Battery</Text>
                <Text style={[styles.headerCell, { width: 180 }]}>
                  Subscription
                </Text>
                <Text style={[styles.headerCell, { width: 120 }]}>Owner</Text>
                <Text style={[styles.headerCell, { width: 80 }]}>SOC</Text>
                <Text style={[styles.headerCell, { width: 80 }]}>Actions</Text>
              </View>

              {filteredDevices.map(item => {
                const telemetry = item.telemetry?.[0];

                return (
                  <View key={item.id} style={styles.tableRow}>
                    {/* Device */}
                    <View style={{ width: 170 }}>
                      <Text style={styles.deviceTitle}>{item.deviceName}</Text>

                      <Text style={styles.deviceSub}>{item.id}</Text>
                    </View>

                    {/* Status */}
                    <View style={{ width: 100 }}>
                      <Text
                        style={{
                          color:
                            item.status === 'ONLINE'
                              ? '#00E676'
                              : item.status === 'OFFLINE'
                              ? '#FF5252'
                              : '#FFB300',
                          fontWeight: '700',
                        }}
                      >
                        {item.status}
                      </Text>
                    </View>

                    {/* Battery */}
                    <Text style={[styles.rowText, { width: 180 }]}>
                      {item.registration?.batteryType || '--'}
                    </Text>

                    {/* Subscription */}
                    <Text style={[styles.rowText, { width: 180 }]}>
                      {item.registration?.dataSubscription || '--'}
                    </Text>

                    {/* Owner */}
                    <Text style={[styles.rowText, { width: 120 }]}>
                      {item.user?.fullName || 'Unassigned'}
                    </Text>

                    {/* SOC */}
                    <Text style={[styles.rowText, { width: 80 }]}>
                      {telemetry?.soc ?? '--'}%
                    </Text>

                    {/* Action */}
                    <TouchableOpacity
                      style={{ width: 80 }}
                      onPress={() =>
                        navigation.navigate('AdminDeviceDetails', {
                          id: item.id,
                        })
                      }
                    >
                      <Text style={styles.viewLink}>View</Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}

        <View style={styles.pagination}>
          <TouchableOpacity
            disabled={page === 1}
            onPress={() => loadDevices(page - 1)}
          >
            <Text>Prev</Text>
          </TouchableOpacity>

          <Text>
            Page {page} of {totalPages}
          </Text>

          <TouchableOpacity
            disabled={page === totalPages}
            onPress={() => loadDevices(page + 1)}
          >
            <Text>Next</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
      <Modal
        visible={showAddDevice}
        transparent
        animationType="fade"
        onRequestClose={() => setShowAddDevice(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Device</Text>

              <TouchableOpacity onPress={() => setShowAddDevice(false)}>
                <Icon name="x" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Device ID"
              placeholderTextColor="#999"
              value={deviceId}
              onChangeText={setDeviceId}
            />

            <TextInput
              style={styles.modalInput}
              placeholder="Device Name"
              placeholderTextColor="#999"
              value={deviceName}
              onChangeText={setDeviceName}
            />

            <TextInput
              style={styles.modalInput}
              placeholder="Data Subscription"
              placeholderTextColor="#999"
              value={dataSubscription}
              onChangeText={setDataSubscription}
            />

            <View style={styles.modalPicker}>
              <Picker
                selectedValue={batteryType}
                onValueChange={setBatteryType}
              >
                <Picker.Item
                  label="Select Battery Type"
                  value=""
                  color="#999"
                />

                <Picker.Item label="Lithium Iron" value="LITHIUM_IRON" />

                <Picker.Item
                  label="Lithium Iron Phosphate"
                  value="LITHIUM_IRON_PHOSPHATE"
                />

                <Picker.Item
                  label="Nickel Metal Hydride"
                  value="NICKEL_METAL_HYDRIDE"
                />

                <Picker.Item
                  label="Lead Acid Batteries"
                  value="LEAD_ACID_BATTERIES"
                />
              </Picker>
            </View>

            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleAddDevice}
            >
              <Text style={styles.saveButtonText}>Add Device</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default AdminDevicesScreen;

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

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },

  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
  },

  subtitle: {
    color: '#8899BB',
    marginTop: 4,
  },

  addButton: {
    backgroundColor: '#2F6BFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 110,
  },

  addButtonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 13,
  },

  addButtonFull: {
    marginTop: 15,
    backgroundColor: '#2F6BFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  countText: {
    color: '#8899BB',
    marginVertical: 15,
  },

  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    margin: '1%',
  },

  statTitle: {
    color: '#8899BB',
    fontSize: 12,
  },

  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 6,
  },

  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginTop: 15,
    marginBottom: 12,
  },

  pickerBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 12,
  },

  deviceCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },

  deviceName: {
    fontSize: 16,
    fontWeight: '700',
  },

  deviceId: {
    color: '#999',
    marginTop: 3,
  },

  statusText: {
    fontWeight: '700',
  },

  infoText: {
    color: '#666',
    marginTop: 6,
  },

  viewBtn: {
    marginTop: 12,
  },

  viewBtnText: {
    color: '#2F6BFF',
    fontWeight: '700',
  },

  emptyBox: {
    alignItems: 'center',
    paddingVertical: 40,
  },

  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
  },

  emptyText: {
    color: '#8899BB',
    marginTop: 6,
  },

  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 20,
  },

  tableContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 10,
  },

  tableHeader: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },

  headerCell: {
    fontWeight: '700',
    color: '#4B5563',
    fontSize: 13,
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },

  deviceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },

  deviceSub: {
    marginTop: 2,
    fontSize: 11,
    color: '#9CA3AF',
  },

  rowText: {
    color: '#111827',
    fontSize: 13,
  },

  viewLink: {
    color: '#2563EB',
    fontWeight: '700',
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  modalContainer: {
    width: '100%',
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },

  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
    color: '#111827',
  },

  modalPicker: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    marginBottom: 16,
  },

  saveButton: {
    backgroundColor: '#2F6BFF',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },

  saveButtonText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
