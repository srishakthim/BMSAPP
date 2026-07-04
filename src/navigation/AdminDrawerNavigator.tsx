import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import AdminDashboardScreen from '../screens/pages/Admin/AdminDashboardScreen';
import AdminDevicesScreen from '../screens/pages/Admin/AdminDevicesScreen';
import AdminAlertsScreen from '../screens/pages/Admin/AdminAlertsScreen';
import AdminUsersScreen from '../screens/pages/Admin/AdminUsersScreen';
import AdminProfileScreen from '../screens/pages/Admin/AdminProfileScreen';
import AdminDrawer from '../components/AdminDrawer';
import AdminAnalyticsScreen from '../screens/pages/Admin/AdminAnalyticsScreen';
import AdminReportsScreen from '../screens/pages/Admin/AdminReportsScreen';
import AdminMonitorScreen from '../screens/pages/Admin/AdminMonitorScreen';
import AdminMapScreen from '../screens/pages/Admin/AdminMapScreen';
import AdminAuditScreen from '../screens/pages/Admin/AdminAuditScreen';

const Drawer = createDrawerNavigator();

export default function AdminDrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={props => <AdminDrawer {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTintColor: '#111827',
        headerShadowVisible: false,

        drawerStyle: {
          backgroundColor: '#FFFFFF',
          width: 280,
        },
      }}
    >
      <Drawer.Screen name="Dashboard" component={AdminDashboardScreen} />
      <Drawer.Screen name="Devices" component={AdminDevicesScreen} />
      <Drawer.Screen name="Analytics" component={AdminAnalyticsScreen} />
      <Drawer.Screen name="Reports" component={AdminReportsScreen} />
      <Drawer.Screen name="Alerts" component={AdminAlertsScreen} />
      <Drawer.Screen name="Monitor" component={AdminMonitorScreen} />
      <Drawer.Screen name="Map" component={AdminMapScreen} />
      <Drawer.Screen name="AuditLogs" component={AdminAuditScreen} />
      <Drawer.Screen name="Users" component={AdminUsersScreen} />
      <Drawer.Screen name="Profile" component={AdminProfileScreen} />
    </Drawer.Navigator>
  );
}
