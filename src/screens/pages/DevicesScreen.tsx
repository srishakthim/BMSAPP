import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';

import Modal from 'react-native-modal';
import { Picker } from '@react-native-picker/picker';
import Icon from 'react-native-vector-icons/Feather';
import { useNavigation } from '@react-navigation/native';
import { getMyDevices, registerDevice } from '../../api/devices';

const DevicesScreen = () => {
  const navigation = useNavigation<any>();
  const [loading, setLoading] = useState(true);

  const [devices, setDevices] = useState<any[]>([]);

  const [search, setSearch] = useState('');

  const [statusFilter, setStatusFilter] = useState('');

  const [batteryTypeFilter, setBatteryTypeFilter] = useState('');

  const [showAddDevice, setShowAddDevice] = useState(false);

  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);

  const [totalDevices, setTotalDevices] = useState(0);

  const [deviceForm, setDeviceForm] = useState({
    deviceId: '',
    deviceName: '',
    dataSubscription: '',
    batteryType: '',
  });

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async (pageNumber = 1) => {
    try {
      setLoading(true);

      const res = await getMyDevices(pageNumber, 12);

      console.log('MY DEVICES RESPONSE =>', JSON.stringify(res, null, 2));
      console.log('DATA =>', JSON.stringify(res.data, null, 2));

      const formatted =
        res.data?.map((item: any) => ({
          ...item.device,

          registration: {
            batteryType: item.batteryType,
            dataSubscription: item.dataSubscription,
          },
        })) || [];

      setDevices(formatted);
      console.log('FORMATTED =>', formatted);

      setTotalDevices(res.pagination?.total || 0);

      setTotalPages(res.pagination?.totalPages || 1);

      setPage(pageNumber);
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  const onlineDevices = devices.filter(d => d.status === 'ONLINE').length;

  const offlineDevices = devices.filter(d => d.status === 'OFFLINE').length;

  const filteredDevices = devices.filter(device => {
    const searchMatch =
      !search ||
      (device.deviceName || '').toLowerCase().includes(search.toLowerCase());

    const statusMatch = !statusFilter || device.status === statusFilter;

    const batteryMatch =
      !batteryTypeFilter ||
      device.registration?.batteryType === batteryTypeFilter;

    return searchMatch && statusMatch && batteryMatch;
  });

  const handleAddDevice = async () => {
    try {
      await registerDevice(deviceForm);

      setShowAddDevice(false);

      setDeviceForm({
        deviceId: '',
        deviceName: '',
        dataSubscription: '',
        batteryType: '',
      });

      loadDevices();

      console.log('Device Added');
    } catch (err) {
      console.log(err);
    }
  };

  const renderDevice = ({ item }: any) => {
    const telemetry = item.telemetry?.[0];

    const soc = telemetry?.soc || 0;

    return (
      <TouchableOpacity style={styles.deviceCard}>
        <View style={styles.deviceHeader}>
          <Text style={styles.deviceName}>{item.deviceName}</Text>

          <Text
            style={{
              color: item.status === 'ONLINE' ? '#00E676' : '#FF5252',
              fontWeight: '700',
            }}
          >
            {item.status}
          </Text>
        </View>

        <Text style={styles.grayText}>
          Battery Type:{' '}
          {item.registration?.batteryType?.replaceAll('_', ' ') || '--'}
        </Text>

        <Text style={styles.grayText}>SOC : {soc}%</Text>

        <Text style={styles.grayText}>
          Voltage : {telemetry?.voltage ?? '--'} V
        </Text>

        <Text style={styles.grayText}>
          Temp : {telemetry?.temperature ?? '--'} °C
        </Text>

        <View style={styles.progressBg}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${soc}%`,
                backgroundColor:
                  soc > 70 ? '#00E676' : soc > 40 ? '#FFB300' : '#FF5252',
              },
            ]}
          />
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={22} color="#111827" />
            </TouchableOpacity>

            <Text style={styles.title}>Devices</Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowAddDevice(true)}
          >
            <Text style={styles.addButtonText}>+ Add Device</Text>
          </TouchableOpacity>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Total Devices</Text>

            <Text style={styles.statValue}>{totalDevices}</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Online</Text>

            <Text style={[styles.statValue, { color: '#00E676' }]}>
              {onlineDevices}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statTitle}>Offline</Text>

            <Text style={[styles.statValue, { color: '#FF5252' }]}>
              {offlineDevices}
            </Text>
          </View>
        </View>

        {/* Search */}
        <TextInput
          placeholder="Search Device..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />

        {/* Status Filter */}
        <View style={styles.pickerBox}>
          <Picker selectedValue={statusFilter} onValueChange={setStatusFilter}>
            <Picker.Item label="All Status" value="" color="#999" />
            <Picker.Item label="ONLINE" value="ONLINE" color="#999" />
            <Picker.Item label="OFFLINE" value="OFFLINE" color="#999" />
          </Picker>
        </View>

        {/* Battery Filter */}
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
              label="Lead Acid"
              value="LEAD_ACID_BATTERIES"
              color="#999"
            />
          </Picker>
        </View>

        {/* Device List */}
        <FlatList
          data={filteredDevices}
          renderItem={renderDevice}
          keyExtractor={item => item.id}
          scrollEnabled={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No devices found</Text>
          }
        />

        {/* Pagination */}
        <View style={styles.pagination}>
          <TouchableOpacity
            disabled={page === 1}
            onPress={() => loadDevices(page - 1)}
          >
            <Text style={styles.pageButton}>Prev</Text>
          </TouchableOpacity>

          <Text>
            Page {page} of {totalPages}
          </Text>

          <TouchableOpacity
            disabled={page === totalPages}
            onPress={() => loadDevices(page + 1)}
          >
            <Text style={styles.pageButton}>Next</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Add Device Modal */}
      <Modal
        isVisible={showAddDevice}
        onBackdropPress={() => setShowAddDevice(false)}
      >
        <View style={styles.modal}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setShowAddDevice(false)}
          >
            <Icon name="x" size={24} color="#111" />
          </TouchableOpacity>

          <Text style={styles.modalTitle}>Add Device</Text>

          <TextInput
            placeholder="Device ID"
            placeholderTextColor="#999"
            value={deviceForm.deviceId}
            onChangeText={text =>
              setDeviceForm({
                ...deviceForm,
                deviceId: text,
              })
            }
            style={styles.input}
          />

          <TextInput
            placeholder="Device Name"
            placeholderTextColor="#999"
            value={deviceForm.deviceName}
            onChangeText={text =>
              setDeviceForm({
                ...deviceForm,
                deviceName: text,
              })
            }
            style={styles.input}
          />

          <TextInput
            placeholder="Data Subscription"
            placeholderTextColor="#999"
            value={deviceForm.dataSubscription}
            onChangeText={text =>
              setDeviceForm({
                ...deviceForm,
                dataSubscription: text,
              })
            }
            style={styles.input}
          />

          <View style={styles.pickerBox}>
            <Picker
              selectedValue={deviceForm.batteryType}
              onValueChange={value =>
                setDeviceForm({
                  ...deviceForm,
                  batteryType: value,
                })
              }
            >
              <Picker.Item label="Select Battery Type" value="" color="#999" />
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
                label="Lead Acid"
                value="LEAD_ACID_BATTERIES"
                color="#999"
              />
            </Picker>
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleAddDevice}>
            <Text
              style={{
                color: '#fff',
                fontWeight: '700',
              }}
            >
              Add Device
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

export default DevicesScreen;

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

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
  },

  addButton: {
    backgroundColor: '#2F6BFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },

  addButtonText: {
    color: '#fff',
    fontWeight: '700',
  },

  headerLeft: {
    flexDirection: 'row',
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

  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 12,
    marginHorizontal: 4,
    borderRadius: 12,
  },

  statTitle: {
    color: '#777',
    fontSize: 12,
  },

  statValue: {
    fontSize: 22,
    fontWeight: '700',
    marginTop: 8,
  },

  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },

  pickerBox: {
    backgroundColor: '#fff',
    borderRadius: 10,
    marginBottom: 12,
  },

  deviceCard: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },

  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },

  deviceName: {
    fontWeight: '700',
    fontSize: 16,
  },

  grayText: {
    color: '#666',
    marginTop: 6,
  },

  progressBg: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    marginTop: 12,
  },

  progressFill: {
    height: 8,
    borderRadius: 10,
  },

  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 20,
  },

  pageButton: {
    color: '#2F6BFF',
    fontWeight: '700',
  },

  emptyText: {
    textAlign: 'center',
    marginTop: 40,
    color: '#888',
  },

  modal: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
  },

  closeButton: {
    alignSelf: 'flex-end',
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
  },

  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 12,
  },

  saveButton: {
    backgroundColor: '#2F6BFF',
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
});
