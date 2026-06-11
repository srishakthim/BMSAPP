import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
} from 'react-native';
import AlertsScreen from '../AlertsScreen';

interface AlertItem {
  id: string;
  title: string;
  message: string;
  type: 'error' | 'warning' | 'info' | 'success';
  timestamp: string;
}

const AdminAlertsScreen: React.FC = () => {
  const [alerts, setAlerts] = useState<AlertItem[]>([
    {
      id: '1',
      title: 'Battery Low',
      message: 'Battery level is below 20%',
      type: 'warning',
      timestamp: '10:30 AM',
    },
    {
      id: '2',
      title: 'System Error',
      message: 'Connection to server failed',
      type: 'error',
      timestamp: '09:15 AM',
    },
    {
      id: '3',
      title: 'Info',
      message: 'Software update available',
      type: 'info',
      timestamp: '08:45 AM',
    },
    {
      id: '4',
      title: 'Success',
      message: 'Data synced successfully',
      type: 'success',
      timestamp: '08:00 AM',
    },
  ]);

  const getTypeColor = (type: string): string => {
    switch (type) {
      case 'error':
        return '#FF6B6B';
      case 'warning':
        return '#FFA500';
      case 'info':
        return '#4A90E2';
      case 'success':
        return '#4CAF50';
      default:
        return '#999999';
    }
  };

  const handleDeleteAlert = (id: string) => {
    setAlerts(alerts.filter((alert) => alert.id !== id));
    Alert.alert('Deleted', 'Alert has been removed');
  };

  const handleClearAll = () => {
    Alert.alert('Clear All', 'Are you sure you want to clear all alerts?', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Clear',
        onPress: () => setAlerts([]),
        style: 'destructive',
      },
    ]);
  };

  const renderAlertItem = ({ item }: { item: AlertItem }) => (
    <View style={[styles.alertCard, { borderLeftColor: getTypeColor(item.type) }]}>
      <View style={styles.alertContent}>
        <Text style={styles.alertTitle}>{item.title}</Text>
        <Text style={styles.alertMessage}>{item.message}</Text>
        <Text style={styles.alertTime}>{item.timestamp}</Text>
      </View>
      <TouchableOpacity
        style={styles.deleteBtn}
        onPress={() => handleDeleteAlert(item.id)}
      >
        <Text style={styles.deleteBtnText}>×</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Alerts</Text>
        {alerts.length > 0 && (
          <TouchableOpacity onPress={handleClearAll}>
            <Text style={styles.clearAllBtn}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {alerts.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No alerts</Text>
        </View>
      ) : (
        <FlatList
          data={alerts}
          renderItem={renderAlertItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          scrollEnabled={true}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
  clearAllBtn: {
    color: '#FF6B6B',
    fontWeight: '600',
    fontSize: 14,
  },
  listContainer: {
    padding: 12,
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  alertMessage: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 6,
  },
  alertTime: {
    fontSize: 12,
    color: '#999999',
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  deleteBtnText: {
    fontSize: 24,
    color: '#666666',
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999999',
  },
});

export default AdminAlertsScreen;
