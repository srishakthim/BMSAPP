import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getUsers } from '../../../api/users';
import Icon from 'react-native-vector-icons/Feather';

interface User {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  role: 'ADMIN' | 'USER';
  status?: 'Active' | 'Inactive';
  lastLoginAt: string | null;
  assignedDevices?: number;
}

const StatCard = ({ title, value }: { title: string; value: number }) => (
  <View style={styles.statCard}>
    <Text style={styles.statTitle}>{title}</Text>
    <Text style={styles.statValue}>{value}</Text>
  </View>
);

const AdminUsersScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<User[]>([]);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);

      const token = await AsyncStorage.getItem('token');

      console.log('TOKEN =>', token);

      const response = await getUsers();

      console.log('USERS RESPONSE =>', response);

      setUsers(response.data || []);
    } catch (error: any) {
      console.log('ERROR =>', error.response?.status, error.response?.data);
    } finally {
      setLoading(false);
    }
  };

  const totalUsers = users.length;

  const activeUsers = users.filter(user => user.status === 'Active').length;
  const adminUsers = users.filter(user => user.role === 'ADMIN').length;
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch =
        (user.fullName || '').toLowerCase().includes(search.toLowerCase()) ||
        (user.email || '').toLowerCase().includes(search.toLowerCase());

      const matchesRole = roleFilter === 'All' || user.role === roleFilter;

      const matchesStatus =
        statusFilter === 'All' || user.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#2F6BFF" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Header */}

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon name="arrow-left" size={24} color="#111" />
        </TouchableOpacity>

        <Text style={styles.title}>Admin Users</Text>

        <View style={{ width: 24 }} />
      </View>
      {/* Summary Cards */}

      <View style={styles.statsRow}>
        <StatCard title="Total Users" value={totalUsers} />

        <StatCard title="Active Users" value={activeUsers} />

        <StatCard title="Admin Users" value={adminUsers} />
      </View>

      {/* Search */}

      <TextInput
        style={styles.searchInput}
        placeholder="Search user..."
        placeholderTextColor="#999"
        value={search}
        onChangeText={setSearch}
      />

      {/* Filters */}

      <View style={styles.pickerBox}>
        <Picker selectedValue={roleFilter} onValueChange={setRoleFilter}>
          <Picker.Item label="All Roles" value="All" color="#999" />
          <Picker.Item label="Admin" value="ADMIN" color="#999" />
          <Picker.Item label="User" value="USER" color="#999" />
        </Picker>
      </View>

      <View style={styles.pickerBox}>
        <Picker selectedValue={statusFilter} onValueChange={setStatusFilter}>
          <Picker.Item label="All Status" value="All" color="#999" />
          <Picker.Item label="Active" value="Active" color="#999" />
          <Picker.Item label="Inactive" value="Inactive" color="#999" />
        </Picker>
      </View>

      {/* User Table */}
      <ScrollView horizontal showsHorizontalScrollIndicator>
        <View style={styles.tableContainer}>
          {/* Header */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.headerCell, { width: 140 }]}>Name</Text>
            <Text style={[styles.headerCell, { width: 220 }]}>Email</Text>
            <Text style={[styles.headerCell, { width: 140 }]}>Phone</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Devices</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Role</Text>
            <Text style={[styles.headerCell, { width: 100 }]}>Status</Text>
            <Text style={[styles.headerCell, { width: 180 }]}>Last Login</Text>
          </View>

          {filteredUsers.length === 0 ? (
            <View style={styles.emptyRow}>
              <Text style={styles.emptyText}>No users found</Text>
            </View>
          ) : (
            filteredUsers.map(user => (
              <View key={user.id} style={styles.tableRow}>
                <Text
                  style={[styles.cellText, { width: 140, fontWeight: '600' }]}
                >
                  {user.fullName || (user as any).name}
                </Text>

                <Text style={[styles.cellText, { width: 220 }]}>
                  {user.email}
                </Text>

                <Text style={[styles.cellText, { width: 140 }]}>
                  {user.phoneNumber || 'N/A'}
                </Text>

                <View style={{ width: 100 }}>
                  <View style={styles.deviceBadge}>
                    <Text style={styles.deviceBadgeText}>
                      {user.assignedDevices || 0}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.cellText,
                    {
                      width: 100,
                      color: user.role === 'ADMIN' ? '#FACC15' : '#60A5FA',
                      fontWeight: '600',
                    },
                  ]}
                >
                  {user.role}
                </Text>

                <Text
                  style={[
                    styles.cellText,
                    {
                      width: 100,
                      color: '#22C55E',
                      fontWeight: '600',
                    },
                  ]}
                >
                  Active
                </Text>

                <Text style={[styles.cellText, { width: 180 }]}>
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleString()
                    : 'Never'}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </ScrollView>
  );
};

export default AdminUsersScreen;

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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 10,
  },

  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111',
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
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },

  statCard: {
    width: '48%',
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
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
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: 12,
  },

  pickerBox: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    marginBottom: 12,
  },

  userCard: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },

  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },

  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },

  userEmail: {
    color: '#8899BB',
    marginTop: 3,
  },

  statusText: {
    fontWeight: '700',
  },

  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 4,
  },

  label: {
    color: '#8899BB',
  },

  value: {
    color: '#111827',
    fontWeight: '600',
  },

  tableContainer: {
    backgroundColor: '#FFF',
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 12,
  },

  tableHeader: {
    backgroundColor: '#F3F4F6',
  },

  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },

  headerCell: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4A5A7A',
  },

  cellText: {
    fontSize: 13,
    color: '#111827',
  },

  deviceBadge: {
    backgroundColor: 'rgba(68,138,255,0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },

  deviceBadgeText: {
    color: '#448AFF',
    fontSize: 12,
    fontWeight: '600',
  },

  emptyRow: {
    padding: 20,
    alignItems: 'center',
  },

  emptyText: {
    color: '#8899BB',
  },
});
