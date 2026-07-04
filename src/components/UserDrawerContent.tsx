import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/Feather';
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function UserDrawerContent(props: any) {
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState('Standard User');

  const menus = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'home',
      tabScreen: 'Home',
    },
    {
      id: 'devices',
      label: 'Devices',
      icon: 'cpu',
      tabScreen: 'Devices',
    },
    {
      id: 'alerts',
      label: 'Alerts',
      icon: 'bell',
      tabScreen: 'Alerts',
    },
    {
      id: 'profile',
      label: 'Profile',
      icon: 'user',
      tabScreen: 'Profile',
    },
    {
      id: 'live-monitor',
      label: 'Live Monitor',
      icon: 'activity',
      screen: 'Monitor',
    },
    {
      id: 'map',
      label: 'Map',
      icon: 'map',
      screen: 'Map',
    },
    {
      id: 'analytics',
      label: 'Analytics',
      icon: 'bar-chart-2',
      screen: 'Analytics',
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: 'file-text',
      screen: 'Reports',
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: 'settings',
      screen: 'Settings',
    },
  ];

  const navigationState = props.navigation.getState();

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');

      props.navigation.replace('Login');
    } catch (error) {
      console.log('Logout Error:', error);
    }
  };

  const currentRoute =
    navigationState.routes[navigationState.index]?.name || 'Dashboard';

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userString = await AsyncStorage.getItem('user');

        if (userString) {
          const user = JSON.parse(userString);

          const name =
            user?.name ||
            `${user?.firstName || ''} ${user?.lastName || ''}`.trim() ||
            'User';

          setUserName(name);
          setUserEmail(user?.email || '');
          setUserRole(user?.role || 'USER');
        }
      } catch (error) {
        console.log('User Load Error:', error);
      }
    };

    loadUser();
  }, []);

  const initial =
    userName
      ?.trim()
      ?.split(' ')
      ?.filter(Boolean)
      ?.map((word: string) => word[0])
      ?.join('')
      ?.substring(0, 2)
      ?.toUpperCase() ||
    userEmail?.charAt(0)?.toUpperCase() ||
    'U';

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Logo */}
      <View style={styles.logoBox}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoCircleText}>⚡</Text>
        </View>

        <Text style={styles.logo}>BMS</Text>

        <Text style={styles.subLogo}>Battery Management System</Text>
      </View>

      {/* Main */}
      <Text style={styles.sectionTitle}>MAIN</Text>

      {menus.slice(0, 4).map(item => {
        const focused =
          currentRoute === item.tabScreen || currentRoute === item.screen;

        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.menuItem, focused && styles.activeMenuItem]}
            onPress={() => {
              if (item.tabScreen) {
                props.navigation.navigate('Dashboard', {
                  screen: item.tabScreen,
                });
              } else {
                props.navigation.navigate(item.screen);
              }
              props.navigation.closeDrawer();
            }}
          >
            <Icon
              name={item.icon}
              size={20}
              color={focused ? '#00E676' : '#64748B'}
            />

            <Text style={[styles.menuText, focused && styles.activeMenuText]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}

      {/* Analytics */}
      <Text style={styles.sectionTitle}>ANALYTICS</Text>

      {menus.slice(4, 7).map(item => {
        const focused = currentRoute === item.screen;

        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.menuItem, focused && styles.activeMenuItem]}
            onPress={() => {
              if (item.tabScreen) {
                props.navigation.navigate('Dashboard', {
                  screen: item.tabScreen,
                });
              } else {
                props.navigation.navigate(item.screen);
              }

              props.navigation.closeDrawer();
            }}
          >
            <Icon
              name={item.icon}
              size={20}
              color={focused ? '#00E676' : '#64748B'}
            />

            <Text style={[styles.menuText, focused && styles.activeMenuText]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}

      {/* Account */}
      <Text style={styles.sectionTitle}>ACCOUNT</Text>

      {menus.slice(7).map(item => {
        const focused = currentRoute === item.screen;

        return (
          <TouchableOpacity
            key={item.id}
            style={[styles.menuItem, focused && styles.activeMenuItem]}
            onPress={() => {
              if (item.tabScreen) {
                props.navigation.navigate('Dashboard', {
                  screen: item.tabScreen,
                });
              } else {
                props.navigation.navigate(item.screen);
              }
            }}
          >
            <Icon
              name={item.icon}
              size={20}
              color={focused ? '#00E676' : '#64748B'}
            />

            <Text style={[styles.menuText, focused && styles.activeMenuText]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        );
      })}

      {/* User Info */}
      <View style={styles.userSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initial}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.userEmail} numberOfLines={1}>
            {userEmail}
          </Text>

          <Text style={styles.userRole}>{userRole}</Text>
        </View>
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Icon name="log-out" size={20} color="#FF5252" />

        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
  },

  logo: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '700',
  },

  logoBox: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 25,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },

  logoCircle: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#00E676',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },

  logoCircleText: {
    fontSize: 18,
  },

  subLogo: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },

  sectionTitle: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 20,
    marginBottom: 10,
    paddingHorizontal: 20,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    marginHorizontal: 10,
    borderRadius: 10,
  },

  menuText: {
    marginLeft: 14,
    color: '#1E293B',
    fontSize: 14,
    flex: 1,
  },

  activeMenuText: {
    color: '#00E676',
    fontWeight: '700',
  },

  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 25,
    marginHorizontal: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },

  activeMenuItem: {
    backgroundColor: '#ECFDF5',
    borderLeftWidth: 4,
    borderLeftColor: '#00E676',
  },

  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },

  avatarText: {
    color: '#16A34A',
    fontWeight: '700',
    fontSize: 16,
  },

  userName: {
    color: '#111827',
    fontWeight: '600',
    fontSize: 14,
  },

  userEmail: {
    color: '#111827',
    fontWeight: '600',
    fontSize: 14,
  },

  userRole: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },

  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    marginTop: 10,
  },

  logoutText: {
    color: '#FF5252',
    marginLeft: 12,
    fontWeight: '600',
  },
});
