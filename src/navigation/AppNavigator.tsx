import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import LoginScreen from '../screens/auth/LoginScreen';
import RegisterScreen from '../screens/auth/RegisterScreen';
import ForgotPasswordScreen from '../screens/auth/ForgotPasswordScreen';
import ResetPasswordScreen from '../screens/auth/ResetPasswordScreen';
import AdminDeviceDetailsScreen from '../screens/pages/Admin/AdminDeviceDetailsScreen';
import AdminDrawerNavigator from './AdminDrawerNavigator';
import UserDrawerNavigator from './UserDrawerNavigator';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="AdminDrawer" component={AdminDrawerNavigator} />
      <Stack.Screen
        name="AdminDeviceDetails"
        component={AdminDeviceDetailsScreen}
      />
      <Stack.Screen name="UserDrawerContent" component={UserDrawerNavigator} />
    </Stack.Navigator>
  );
};

export default AppNavigator;
