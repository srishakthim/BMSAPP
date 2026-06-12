import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import AdminDashboardScreen from '../screens/pages/Admin/AdminDashboardScreen';
import AdminAlertsScreen from '../screens/pages/Admin/AdminAlertsScreen';
import AdminDevicesScreen from '../screens/pages/Admin/AdminDevicesScreen';
import AdminUsersScreen from '../screens/pages/Admin/AdminUsersScreen';
import AdminProfileScreen from '../screens/pages/Admin/AdminProfileScreen';

import BottomTabBar from '../components/BottomTabBar';

const Tab = createBottomTabNavigator();

export default function AdminTabs() {
  return (
    <Tab.Navigator
      tabBar={props => <BottomTabBar {...props} />}
      screenOptions={{ headerShown: false }}
    >
      <Tab.Screen name="Dashboard" component={AdminDashboardScreen} />

      <Tab.Screen name="Devices" component={AdminDevicesScreen} />

      <Tab.Screen name="Alerts" component={AdminAlertsScreen} />

      <Tab.Screen name="Users" component={AdminUsersScreen} />

      <Tab.Screen name="Profile" component={AdminProfileScreen} />
    </Tab.Navigator>
  );
}
