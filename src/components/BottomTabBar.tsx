import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/Feather';

const BottomTabBar = ({ state, navigation }: any) => {
  const icons: any = {
    // User Tabs
    Home: 'home',
    Devices: 'cpu',
    Alerts: 'bell',
    Profile: 'user',

    // Admin Tabs
    Dashboard: 'home',
    Users: 'users',
  };

  return (
    <View style={styles.container}>
      {state.routes.map((route: any, index: number) => {
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <TouchableOpacity
            key={route.key}
            onPress={onPress}
            style={styles.tab}
          >
            <Icon
              name={icons[route.name] || 'circle'}
              size={22}
              color={isFocused ? '#00E676' : '#8FA0B8'}
            />

            <Text style={[styles.label, isFocused && styles.active]}>
              {route.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default BottomTabBar;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    height: 70,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#E5E9F0',
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  label: {
    fontSize: 12,
    color: '#8FA0B8',
    marginTop: 4,
  },

  active: {
    color: '#00E676',
    fontWeight: '700',
  },
});
