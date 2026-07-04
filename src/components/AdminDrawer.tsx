import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import Icon from 'react-native-vector-icons/Feather';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

export default function AdminDrawer(props: any) {
  const menus = [
    {
      label: 'Dashboard',
      icon: 'home',
      screen: 'Dashboard',
    },
    {
      label: 'Devices',
      icon: 'cpu',
      screen: 'Devices',
    },
    {
      label: 'Live Monitor',
      icon: 'activity',
      screen: 'Monitor',
    },
    {
      label: 'Alerts',
      icon: 'bell',
      screen: 'Alerts',
    },
    {
      label: 'Analytics',
      icon: 'bar-chart-2',
      screen: 'Analytics',
    },
    {
      label: 'Reports',
      icon: 'file-text',
      screen: 'Reports',
    },
    {
      label: 'Map View',
      icon: 'map',
      screen: 'Map',
    },
    {
      label: 'Audit Logs',
      icon: 'clipboard',
      screen: 'AuditLogs',
    },
    {
      label: 'Users',
      icon: 'users',
      screen: 'Users',
    },
    {
      label: 'Settings',
      icon: 'settings',
      screen: 'Settings',
    },
    {
      label: 'Profile',
      icon: 'user',
      screen: 'Profile',
    },
    {
      label: 'Logout',
      icon: 'log-out',
      screen: 'Logout',
    },
  ];

  const currentRoute =
    props.state?.routeNames?.[props.state?.index] || 'Dashboard';

  return (
    <DrawerContentScrollView
      {...props}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.logoBox}>
        <View style={styles.logoCircle}>
          <Text style={styles.logoCircleText}>B</Text>
        </View>

        <Text style={styles.logo}>BMS</Text>

        <Text style={styles.subLogo}>Battery Management System</Text>
      </View>

      {/* Menus */}
      <View style={styles.menuContainer}>
        {menus.map(item => {
          const focused = currentRoute === item.screen;

          return (
            <TouchableOpacity
              key={item.screen}
              style={[styles.menuItem, focused && styles.activeMenuItem]}
              onPress={async () => {
                if (item.screen === 'Logout') {
                  Alert.alert('Logout', 'Are you sure you want to logout?', [
                    {
                      text: 'Cancel',
                      style: 'cancel',
                    },
                    {
                      text: 'Logout',
                      style: 'destructive',
                      onPress: async () => {
                        try {
                          await AsyncStorage.clear();

                          props.navigation.closeDrawer();

                          props.navigation.reset({
                            index: 0,
                            routes: [{ name: 'Login' }],
                          });
                        } catch (e) {
                          console.log(e);
                        }
                      },
                    },
                  ]);
                } else {
                  props.navigation.navigate(item.screen);
                }
              }}
            >
              <Icon
                name={item.icon}
                size={20}
                color={focused ? '#00C853' : '#64748B'}
              />

              <Text style={[styles.menuText, focused && styles.activeMenuText]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>BMS Admin Panel v1.0</Text>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
  },

  logoBox: {
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    marginBottom: 15,
  },

  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#00E676',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },

  logoCircleText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '700',
  },

  logo: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },

  subLogo: {
    marginTop: 5,
    color: '#6B7280',
    fontSize: 13,
  },

  menuContainer: {
    paddingHorizontal: 12,
  },

  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 6,
  },

  activeMenuItem: {
    backgroundColor: '#ECFDF5',
  },

  menuText: {
    marginLeft: 14,
    fontSize: 15,
    color: '#111827',
    fontWeight: '500',
  },

  activeMenuText: {
    color: '#00C853',
    fontWeight: '700',
  },

  footer: {
    marginTop: 'auto',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },

  footerText: {
    textAlign: 'center',
    color: '#94A3B8',
    fontSize: 12,
  },
});
