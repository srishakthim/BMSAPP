import React, {useState} from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  StyleSheet,
} from 'react-native';

import Icon from 'react-native-vector-icons/Feather';

const LoginScreen = ({navigation}: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar
        backgroundColor="#EEF3F1"
        barStyle="dark-content"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>

        {/* TOP SECTION */}
        <View style={styles.topSection}>

          {/* LOGO */}
          <View style={styles.logoContainer}>
            <Text style={styles.logoIcon}>🔋</Text>
          </View>

          {/* TITLE */}
          <Text style={styles.logoTitle}>BMS</Text>

          {/* SUBTITLE */}
          <Text style={styles.logoSubtitle}>
            BATTERY MANAGEMENT SYSTEM
          </Text>

          {/* DESCRIPTION */}
          <Text style={styles.description}>
            Monitor, Protect and Optimize your battery
            {'\n'}
            performance in real-time.
          </Text>
        </View>

        {/* FORM */}
        <View style={styles.formSection}>

          {/* HEADING */}
          <Text style={styles.welcome}>
            Welcome Back!
          </Text>

          <Text style={styles.welcomeSub}>
            Sign in to continue to your dashboard
          </Text>

          {/* EMAIL */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              □ Email address <Text style={styles.star}>*</Text>
            </Text>

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="admin@bms.io"
              placeholderTextColor="#7C7C7C"
              keyboardType="email-address"
              style={styles.input}
            />
          </View>

          {/* PASSWORD */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>
              □ Password <Text style={styles.star}>*</Text>
            </Text>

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
                onPress={() => setShowPassword(!showPassword)}>
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={22}
                  color="#5C6C8A"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* REMEMBER */}
          <View style={styles.rowBetween}>

            <View style={styles.rememberRow}>
              <View style={styles.checkbox} />

              <Text style={styles.rememberText}>
                Remember me
              </Text>
            </View>

            <TouchableOpacity>
              <Text style={styles.forgotText}>
                Forgot password?
              </Text>
            </TouchableOpacity>
          </View>

          {/* SIGN IN BUTTON */}
          <TouchableOpacity
            style={styles.signInButton}
            onPress={() => navigation.navigate('Dashboard')}>

            <Text style={styles.signInText}>
              SIGN IN
            </Text>
          </TouchableOpacity>

          {/* DIVIDER */}
          <View style={styles.dividerRow}>
            <View style={styles.line} />

            <Text style={styles.orText}>
              or continue with
            </Text>

            <View style={styles.line} />
          </View>

          {/* GOOGLE */}
          <TouchableOpacity style={styles.socialButton}>
            <Text style={styles.googleIcon}>G</Text>

            <Text style={styles.socialText}>
              Google
            </Text>
          </TouchableOpacity>

          {/* MICROSOFT */}
          <TouchableOpacity
            style={[styles.socialButton, {marginBottom: 70}]}>
            <Text style={styles.microsoftIcon}>⊞</Text>

            <Text style={styles.socialText}>
              Microsoft
            </Text>
          </TouchableOpacity>

          {/* SIGNUP */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Register')}
            style={{marginBottom: 70}}>

            <Text style={styles.signupText}>
              Don't have an account?
              <Text style={styles.signupGreen}>
                {' '}Sign up
              </Text>
            </Text>
          </TouchableOpacity>

          {/* COPYRIGHT */}
          <Text style={styles.copyright}>
            © 2025 BMS Platform. All rights reserved.
          </Text>

          {/* BOTTOM TAGS */}
          <View style={styles.bottomPills}>

            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>
                Real-time Monitoring
              </Text>
            </View>

            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>
                Smart Alerts
              </Text>
            </View>

          </View>

        </View>
      </ScrollView>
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
    paddingTop: 50,
    paddingBottom: 70,
  },

  logoContainer: {
    width: 105,
    height: 105,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: '#00E676',
    backgroundColor: '#DDF2E7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },

  logoIcon: {
    fontSize: 42,
    color: '#00E676',
  },

  logoTitle: {
    fontSize: 56,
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
    paddingTop: 52,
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

  label: {
    color: '#5A8CF5',
    fontSize: 16,
    marginBottom: 14,
  },

  star: {
    color: '#00E676',
  },

  input: {
    height: 74,
    borderWidth: 2,
    borderColor: '#5C6C8A',
    borderRadius: 22,
    paddingHorizontal: 24,
    fontSize: 18,
    color: '#000',
    backgroundColor: '#FFF',
  },

  passwordBox: {
    height: 74,
    borderWidth: 2,
    borderColor: '#5C6C8A',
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
    borderRadius: 4,
    marginRight: 12,
  },

  rememberText: {
    color: '#5A8CF5',
    fontSize: 16,
  },

  forgotText: {
    color: '#2D46FF',
    fontSize: 16,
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
    backgroundColor: '#00E676',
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

  signupText: {
    textAlign: 'center',
    color: '#A0AEC0',
    fontSize: 18,
  },

  signupGreen: {
    color: '#00E676',
    fontWeight: '700',
  },

  copyright: {
    textAlign: 'center',
    color: '#5E7397',
    fontSize: 16,
    marginBottom: 52,
  },

  bottomPills: {
    flexDirection: 'row',
    justifyContent: 'center',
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
});