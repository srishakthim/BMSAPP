// navigation/AdminTabs.tsx

import React from 'react';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';

import AdminDashboardScreen from '../screens/pages/Admin/AdminDashboardScreen';
import AdminAlertsScreen from '../screens/pages/Admin/AdminAlertsScreen';
import AdminDevicesScreen from '../screens/pages/Admin/AdminDevicesScreen';
import AdminUsersScreen from '../screens/pages/Admin/AdminUsersScreen';
import AdminProfileScreen from '../screens/pages/Admin/AdminProfileScreen';

const Tab = createBottomTabNavigator();

export default function AdminTabs() {
  return (
    <Tab.Navigator screenOptions={{headerShown:false}}>
      <Tab.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
      />

      <Tab.Screen
        name="AdminDevices"
        component={AdminDevicesScreen}
      />

      <Tab.Screen
        name="AdminAlerts"
        component={AdminAlertsScreen}
      />

      <Tab.Screen
        name="AdminUsers"
        component={AdminUsersScreen}
      />

      <Tab.Screen
        name="AdminProfile"
        component={AdminProfileScreen}
      />
    </Tab.Navigator>
  );
}