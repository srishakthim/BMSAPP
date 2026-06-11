import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
} from 'react-native';

interface User {
  id: string;
  name: string;
  email: string;
  role: 'Admin' | 'Manager' | 'User';
  status: 'Active' | 'Inactive';
}

const AdminUsersScreen: React.FC = () => {
  const [users, setUsers] = useState<User[]>([
    {
      id: '1',
      name: 'Priya Natarajan',
      email: 'priya.natarajan@example.com',
      role: 'Admin',
      status: 'Active',
    },
    {
      id: '2',
      name: 'Anil Kumar',
      email: 'anil.kumar@example.com',
      role: 'Manager',
      status: 'Active',
    },
    {
      id: '3',
      name: 'Meena Iyer',
      email: 'meena.iyer@example.com',
      role: 'User',
      status: 'Inactive',
    },
    {
      id: '4',
      name: 'Ravi Shankar',
      email: 'ravi.shankar@example.com',
      role: 'User',
      status: 'Active',
    },
  ]);
  const [searchText, setSearchText] = useState('');

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const query = searchText.toLowerCase().trim();
        return (
          user.name.toLowerCase().includes(query) ||
          user.email.toLowerCase().includes(query) ||
          user.role.toLowerCase().includes(query)
        );
      }),
    [searchText, users]
  );

  const handleToggleStatus = (userId: string) => {
    setUsers((prevUsers) =>
      prevUsers.map((user) =>
        user.id === userId
          ? {
              ...user,
              status: user.status === 'Active' ? 'Inactive' : 'Active',
            }
          : user
      )
    );
  };

  const handleRemoveUser = (user: User) => {
    Alert.alert(
      'Remove User',
      `Remove ${user.name} from the team?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            setUsers((prevUsers) => prevUsers.filter((item) => item.id !== user.id)),
        },
      ]
    );
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View style={styles.userCard}>
      <View style={styles.userHeader}>
        <View>
          <Text style={styles.userName}>{item.name}</Text>
          <Text style={styles.userEmail}>{item.email}</Text>
        </View>
        <View style={item.status === 'Active' ? styles.statusBadgeActive : styles.statusBadgeInactive}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.userDetails}>
        <Text style={styles.userRole}>{item.role}</Text>
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleToggleStatus(item.id)}
          >
            <Text style={styles.actionButtonText}>
              {item.status === 'Active' ? 'Deactivate' : 'Activate'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.removeButton]}
            onPress={() => handleRemoveUser(item)}
          >
            <Text style={[styles.actionButtonText, styles.removeButtonText]}>
              Remove
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Users</Text>
        <Text style={styles.subtitle}>Manage admin and team accounts</Text>
      </View>

      <View style={styles.searchContainer}>
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search by name, email, or role"
          placeholderTextColor="#999"
          style={styles.searchInput}
        />
      </View>

      {filteredUsers.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No users match your search.</Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={renderUserItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingTop: 20,
    paddingBottom: 18,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e8ecf1',
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#1f2d3d',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#6b7a8a',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    height: 48,
    paddingHorizontal: 16,
    color: '#1f2d3d',
    borderWidth: 1,
    borderColor: '#d7dee6',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  userCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  userHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#172b4d',
  },
  userEmail: {
    marginTop: 4,
    fontSize: 14,
    color: '#677280',
  },
  statusBadgeActive: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#e6f7ff',
  },
  statusBadgeInactive: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#f9ecec',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0b5f88',
  },
  userDetails: {
    borderTopWidth: 1,
    borderTopColor: '#f0f3f7',
    paddingTop: 12,
  },
  userRole: {
    fontSize: 14,
    fontWeight: '500',
    color: '#44515d',
    marginBottom: 10,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  actionButton: {
    backgroundColor: '#1f7aea',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  removeButton: {
    backgroundColor: '#f3f3f5',
  },
  actionButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
  removeButtonText: {
    color: '#d14436',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#7a8a9f',
  },
});

export default AdminUsersScreen;
