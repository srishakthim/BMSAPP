import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';

interface Device {
  id: string;
  name: string;
  status: string;
  battery: number;
}

const AdminDevicesScreen: React.FC = () => {
  const [devices] = React.useState<Device[]>([
    {
      id: '1',
      name: 'Device 1',
      status: 'Online',
      battery: 85,
    },
    {
      id: '2',
      name: 'Device 2',
      status: 'Offline',
      battery: 45,
    },
    {
      id: '3',
      name: 'Device 3',
      status: 'Online',
      battery: 92,
    },
  ]);

  const renderDeviceItem = ({ item }: { item: Device }) => (
    <TouchableOpacity style={styles.deviceCard}>
      <View style={styles.deviceHeader}>
        <Text style={styles.deviceName}>{item.name}</Text>
        <Text
          style={[
            styles.status,
            item.status === 'Online'
              ? styles.statusOnline
              : styles.statusOffline,
          ]}
        >
          {item.status}
        </Text>
      </View>
      <View style={styles.deviceInfo}>
        <Text style={styles.batteryText}>Battery: {item.battery}%</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Devices</Text>
      </View>
      <ScrollView style={styles.content}>
        {devices.length > 0 ? (
          <FlatList
            data={devices}
            renderItem={renderDeviceItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No devices found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingTop: 16,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  deviceCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  deviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  status: {
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusOnline: {
    backgroundColor: '#d4edda',
    color: '#155724',
  },
  statusOffline: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
  },
  deviceInfo: {
    marginTop: 8,
  },
  batteryText: {
    fontSize: 14,
    color: '#666',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#999',
  },
});

export default AdminDevicesScreen;
