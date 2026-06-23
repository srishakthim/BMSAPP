import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Feather';
import Toast from 'react-native-toast-message';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { loginUser } from '../../api/auth';
import { loginWithGoogle, loginWithMicrosoft } from '../../api/auth.oauth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { jwtDecode } from 'jwt-decode';

const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const handleLogin = async () => {
    try {
      const response = await loginUser({
        email,
        password,
      });

      console.log('LOGIN RESPONSE =>', JSON.stringify(response.data, null, 2));

      const data = response?.data?.data;

      if (!data) {
        Toast.show({
          type: 'error',
          text1: 'Login Failed',
          text2: 'Invalid response from server',
        });
        return;
      }

      const accessToken = data?.accessToken;
      const refreshToken = data?.refreshToken;
      const user = data?.user;

      // Get role from user object
      let role = user?.role;

      // Fallback: get role from JWT token
      if (!role && accessToken) {
        const decoded: any = jwtDecode(accessToken);

        console.log('DECODED TOKEN =>', decoded);

        role = decoded?.role;
      }

      role = String(role || '').toUpperCase();

      console.log('USER =>', user);
      console.log('ROLE =>', role);

      await AsyncStorage.setItem('token', accessToken);

      await AsyncStorage.setItem('refreshToken', refreshToken);

      await AsyncStorage.setItem('user', JSON.stringify(user));

      await AsyncStorage.setItem('role', role);

      Toast.show({
        type: 'success',
        text1: 'Login Successful',
        text2: `Role: ${role}`,
      });

      if (role === 'ADMIN') {
        navigation.replace('AdminDrawer');
      } else {
        navigation.replace('UserDrawerContent');
      }
    } catch (error: any) {
      console.log('LOGIN ERROR =>', error?.response?.data || error);

      Toast.show({
        type: 'error',
        text1: 'Login Failed',
        text2: error?.response?.data?.message || 'Invalid Credentials',
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#EEF3F1" barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* TOP SECTION */}
        <View style={styles.topSection}>
          {/* LOGO */}
          <View style={styles.logoContainer}>
            <Icon name="battery-charging" size={42} color="#00E676" />
          </View>

          {/* TITLE */}
          <Text style={styles.logoTitle}>BMS</Text>

          {/* SUBTITLE */}
          <Text style={styles.logoSubtitle}>BATTERY MANAGEMENT SYSTEM</Text>

          {/* DESCRIPTION */}
          <Text style={styles.description}>
            Monitor, Protect and Optimize your battery
            {'\n'}
            performance in real-time.
          </Text>
        </View>

        {/* FORM SECTION */}
        <View style={styles.formSection}>
          {/* WELCOME */}
          <Text style={styles.welcome}>Welcome Back!</Text>

          <Text style={styles.welcomeSub}>
            Sign in to continue to your dashboard
          </Text>

          {/* EMAIL */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <View style={styles.smallBox} />

              <Text style={styles.label}>Email address</Text>

              <Text style={styles.star}>*</Text>
            </View>

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="admin@bms.io"
              placeholderTextColor="#7C7C7C"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
          </View>

          {/* PASSWORD */}
          <View style={styles.fieldContainer}>
            <View style={styles.labelRow}>
              <View style={styles.smallBox} />

              <Text style={styles.label}>Password</Text>

              <Text style={styles.star}>*</Text>
            </View>

            <View style={styles.passwordBox}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="password123"
                placeholderTextColor="#7C7C7C"
                secureTextEntry={!showPassword}
                style={styles.passwordInput}
              />

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color="#5C6C8A"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* REMEMBER + FORGOT */}
          <View style={styles.rowBetween}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.rememberRow}
              onPress={() => setRememberMe(!rememberMe)}
            >
              <View
                style={[styles.checkbox, rememberMe && styles.checkboxActive]}
              >
                {rememberMe ? (
                  <Icon name="check" size={14} color="#FFF" />
                ) : null}
              </View>

              <Text style={styles.rememberText}>Remember me</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => navigation.navigate('ForgotPassword')}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          {/* SIGN IN */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.signInButton}
            onPress={handleLogin}
          >
            <Text style={styles.signInText}>SIGN IN</Text>
          </TouchableOpacity>

          {/* DIVIDER */}
          <View style={styles.dividerRow}>
            <View style={styles.line} />

            <Text style={styles.orText}>or continue with</Text>

            <View style={styles.line} />
          </View>

          {/* GOOGLE */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.socialButton}
            onPress={loginWithGoogle}
          >
            <MaterialCommunityIcons
              name="google"
              size={26}
              color="#EA4335"
              style={{ marginRight: 14 }}
            />
            <Text style={styles.socialText}>Google</Text>
          </TouchableOpacity>

          {/* MICROSOFT */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.socialButton, { marginBottom: 65 }]}
            onPress={loginWithMicrosoft}
          >
            <MaterialCommunityIcons
              name="microsoft"
              size={26}
              color="#0078D4"
              style={{ marginRight: 14 }}
            />
            <Text style={styles.socialText}>Microsoft</Text>
          </TouchableOpacity>

          {/* SIGNUP */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Register')}
            style={styles.signupContainer}
          >
            <Text style={styles.signupText}>
              Don't have an account?
              <Text style={styles.signupGreen}> Sign up</Text>
            </Text>
          </TouchableOpacity>

          {/* BOTTOM TAGS */}
          <View style={styles.bottomPills}>
            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>Real-time Monitoring</Text>
            </View>

            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>Smart Alerts</Text>
            </View>
          </View>

          {/* COPYRIGHT */}
          <Text style={styles.copyright}>
            © 2025 BMS Platform. All rights reserved.
          </Text>
        </View>
      </ScrollView>

      <Toast />
    </SafeAreaView>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F7F7',
  },

  scrollContent: {
    paddingBottom: 40,
  },

  topSection: {
    backgroundColor: '#EEF3F1',
    alignItems: 'center',
    paddingTop: 52,
    paddingBottom: 72,
  },

  logoContainer: {
    width: 118,
    height: 118,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#00E676',
    backgroundColor: '#DDF2E7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },

  logoTitle: {
    fontSize: 58,
    fontWeight: '900',
    color: '#071126',
    marginBottom: 12,
  },

  logoSubtitle: {
    fontSize: 15,
    color: '#72809A',
    letterSpacing: 4,
    fontWeight: '600',
  },

  description: {
    marginTop: 42,
    textAlign: 'center',
    fontSize: 18,
    color: '#50627D',
    lineHeight: 34,
    paddingHorizontal: 28,
  },

  formSection: {
    paddingHorizontal: 30,
    paddingTop: 54,
  },

  welcome: {
    textAlign: 'center',
    fontSize: 48,
    fontWeight: '900',
    color: '#000',
  },

  welcomeSub: {
    textAlign: 'center',
    color: '#5A8CF5',
    fontSize: 17,
    marginTop: 12,
    marginBottom: 52,
  },

  fieldContainer: {
    marginBottom: 34,
  },

  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  smallBox: {
    width: 15,
    height: 15,
    borderWidth: 2,
    borderColor: '#5A8CF5',
    borderRadius: 3,
    marginRight: 10,
  },

  label: {
    color: '#5A8CF5',
    fontSize: 16,
    fontWeight: '500',
  },

  star: {
    color: '#00E676',
    fontSize: 18,
    marginLeft: 4,
    fontWeight: '700',
  },

  input: {
    height: 74,
    borderWidth: 2,
    borderColor: '#4D5D78',
    borderRadius: 22,
    paddingHorizontal: 24,
    fontSize: 18,
    color: '#000',
    backgroundColor: '#FFF',
  },

  passwordBox: {
    height: 74,
    borderWidth: 2,
    borderColor: '#4D5D78',
    borderRadius: 22,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },

  passwordInput: {
    flex: 1,
    fontSize: 18,
    color: '#000',
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 50,
  },

  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 2,
    borderColor: '#18B7D7',
    borderRadius: 5,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFF',
  },

  checkboxActive: {
    backgroundColor: '#18B7D7',
  },

  rememberText: {
    color: '#5A8CF5',
    fontSize: 16,
  },

  forgotText: {
    color: '#2D46FF',
    fontSize: 16,
    fontWeight: '500',
  },

  signInButton: {
    height: 78,
    borderRadius: 22,
    backgroundColor: '#00E676',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 58,

    shadowColor: '#00E676',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 12,

    elevation: 8,
  },

  signInText: {
    color: '#000',
    fontSize: 24,
    fontWeight: '900',
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 52,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#D5D9E0',
  },

  orText: {
    marginHorizontal: 18,
    color: '#5A8CF5',
    fontSize: 15,
  },

  socialButton: {
    height: 74,
    borderRadius: 20,
    borderColor: '#00E676',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 22,
  },

  googleIcon: {
    fontSize: 30,
    color: '#EA4335',
    marginRight: 16,
    fontWeight: '900',
  },

  microsoftIcon: {
    fontSize: 28,
    color: '#0078D4',
    marginRight: 16,
    fontWeight: '900',
  },

  socialText: {
    fontSize: 22,
    color: '#000',
    fontWeight: '500',
  },

  signupContainer: {
    marginBottom: 60,
  },

  signupText: {
    textAlign: 'center',
    color: '#A0AEC0',
    fontSize: 18,
  },

  signupGreen: {
    color: '#00E676',
    fontWeight: '700',
  },

  bottomPills: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 50,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D9DEE5',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 11,
    marginHorizontal: 6,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 4,

    elevation: 2,
  },

  greenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#00E676',
    marginRight: 10,
  },

  pillText: {
    color: '#53627C',
    fontSize: 15,
    fontWeight: '500',
  },

  copyright: {
    textAlign: 'center',
    color: '#5E7397',
    fontSize: 16,
  },
});
