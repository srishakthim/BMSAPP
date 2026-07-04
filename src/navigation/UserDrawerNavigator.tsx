import React from 'react';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { View, Text } from 'react-native';

import UserTabs from '../components/UserTabs';
import UserDrawerContent from '../components/UserDrawerContent';
import AnalyticsScreen from '../screens/pages/AnalyticsScreen';
import ReportsScreen from '../screens/pages/ReportsScreen';
import MonitorScreen from '../screens/pages/MonitorScreen';
import MapScreen from '../screens/pages/MapScreen';
// import SettingsScreen from '../screens/pages/SettingsScreen';

const Drawer = createDrawerNavigator();

export default function UserDrawerNavigator() {
  return (
    <Drawer.Navigator
      drawerContent={props => <UserDrawerContent {...props} />}
      screenOptions={{
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTintColor: '#111827',
        headerShadowVisible: false,
        drawerStyle: {
          width: 280,
          backgroundColor: '#FFFFFF',
        },
      }}
    >
      <Drawer.Screen
        name="Dashboard"
        component={UserTabs}
        options={{
          headerTitle: () => (
            <View>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '700',
                  color: '#111827',
                }}
              >
                My Battery Dashboard
              </Text>

              <Text
                style={{
                  fontSize: 12,
                  color: '#64748B',
                }}
              >
                Real-time overview of assigned battery systems
              </Text>
            </View>
          ),
        }}
      />

      <Drawer.Screen
        name="Analytics"
        component={AnalyticsScreen}
        options={{
          title: 'Analytics',
        }}
      />

      <Drawer.Screen name="Reports" component={ReportsScreen} />
      <Drawer.Screen name="Monitor" component={MonitorScreen} />
      <Drawer.Screen name="Map" component={MapScreen} />
    </Drawer.Navigator>
  );
}
