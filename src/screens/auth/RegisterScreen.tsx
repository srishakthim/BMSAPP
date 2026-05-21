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

const RegisterScreen = ({navigation}: any) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');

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
            Monitor, Protect and Optimize your battery{'\n'}
            performance in real-time.
          </Text>
        </View>

        {/* FORM SECTION */}
        <View style={styles.formSection}>

          {/* HEADING */}
          <Text style={styles.heading}>
            Create Account 🎉
          </Text>

          <Text style={styles.headingSub}>
            Join and start learning today.
          </Text>

          {/* NAME */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Name</Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="admin"
              placeholderTextColor="#8FA0B8"
              style={styles.input}
            />
          </View>

          {/* EMAIL */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Email Address</Text>

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="admin@bms.io"
              placeholderTextColor="#8FA0B8"
              keyboardType="email-address"
              style={styles.input}
            />
          </View>

          {/* PASSWORD */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Password</Text>

            <View style={styles.passwordBox}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor="#8FA0B8"
                secureTextEntry
                style={styles.passwordInput}
              />

              <Text style={styles.eye}>👁️</Text>
            </View>
          </View>

          {/* CONFIRM PASSWORD */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Confirm Password</Text>

            <View style={styles.passwordBox}>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter your password"
                placeholderTextColor="#8FA0B8"
                secureTextEntry
                style={styles.passwordInput}
              />

              <Text style={styles.eye}>🙈</Text>
            </View>
          </View>

          {/* PHONE */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Phone Number</Text>

            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Enter your phone number"
              placeholderTextColor="#8FA0B8"
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>

          {/* TERMS */}
          <View style={styles.termsContainer}>

            <View style={styles.checkbox}>
              <Text style={styles.check}>✓</Text>
            </View>

            <Text style={styles.termsText}>
              I agree to the Terms & Condition
            </Text>
          </View>

          {/* SIGN UP */}
          <TouchableOpacity style={styles.signUpButton}>
            <Text style={styles.signUpText}>
              SIGN UP
            </Text>
          </TouchableOpacity>

          {/* DIVIDER */}
          <View style={styles.dividerRow}>
            <View style={styles.line} />

            <Text style={styles.orText}>
              OR
            </Text>

            <View style={styles.line} />
          </View>

          {/* GOOGLE */}
          <TouchableOpacity style={styles.googleButton}>
            <Text style={styles.googleIcon}>🌐</Text>

            <Text style={styles.googleText}>
              Continue with Google
            </Text>
          </TouchableOpacity>

          {/* LOGIN */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            style={{marginBottom: 55}}>

            <Text style={styles.loginText}>
              Don’t have any account?
              <Text style={styles.loginGreen}>
                {' '}Sign Up
              </Text>
            </Text>
          </TouchableOpacity>

          {/* BOTTOM PILLS */}
          <View style={styles.bottomPills}>

            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>
                Real-time
              </Text>
            </View>

            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>
                Smart Alerts
              </Text>
            </View>

            <View style={styles.pill}>
              <View style={styles.greenDot} />

              <Text style={styles.pillText}>
                Analytics
              </Text>
            </View>

          </View>

        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

export default RegisterScreen;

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
    paddingTop: 48,
    paddingBottom: 60,
  },

  logoContainer: {
    width: 105,
    height: 105,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: '#00E676',
    backgroundColor: '#DDF2E7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },

  logoIcon: {
    fontSize: 40,
    color: '#00E676',
  },

  logoTitle: {
    fontSize: 52,
    fontWeight: '900',
    color: '#071126',
    marginBottom: 10,
  },

  logoSubtitle: {
    fontSize: 14,
    color: '#6F7D98',
    letterSpacing: 4,
    fontWeight: '600',
  },

  description: {
    marginTop: 35,
    textAlign: 'center',
    fontSize: 17,
    color: '#4D5D76',
    lineHeight: 34,
    paddingHorizontal: 35,
  },

  formSection: {
    paddingHorizontal: 30,
    paddingTop: 45,
  },

  heading: {
    textAlign: 'center',
    fontSize: 42,
    fontWeight: '900',
    color: '#071126',
  },

  headingSub: {
    textAlign: 'center',
    fontSize: 17,
    color: '#72809A',
    marginTop: 16,
    marginBottom: 52,
  },

  fieldContainer: {
    marginBottom: 30,
  },

  label: {
    color: '#4D5D76',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 14,
  },

  input: {
    height: 72,
    borderWidth: 1.5,
    borderColor: '#D5D9E1',
    borderRadius: 18,
    backgroundColor: '#FFF',
    paddingHorizontal: 24,
    fontSize: 17,
    color: '#000',
  },

  passwordBox: {
    height: 72,
    borderWidth: 1.5,
    borderColor: '#D5D9E1',
    borderRadius: 18,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  passwordInput: {
    flex: 1,
    fontSize: 17,
    color: '#000',
  },

  eye: {
    fontSize: 22,
  },

  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 45,
  },

  checkbox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#1D7CF2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },

  check: {
    color: '#FFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  termsText: {
    color: '#4A56E2',
    fontSize: 17,
    fontWeight: '500',
  },

  signUpButton: {
    height: 76,
    backgroundColor: '#00E676',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 65,

    shadowColor: '#00E676',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,

    elevation: 8,
  },

  signUpText: {
    color: '#000',
    fontSize: 22,
    fontWeight: '900',
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 55,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#D9DEE5',
  },

  orText: {
    marginHorizontal: 24,
    color: '#98A5BB',
    fontSize: 18,
    fontWeight: '700',
  },

  googleButton: {
    height: 78,
    borderWidth: 1.5,
    borderColor: '#D5D9E1',
    borderRadius: 18,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 55,
  },

  googleIcon: {
    fontSize: 34,
    marginRight: 14,
  },

  googleText: {
    color: '#4C5B74',
    fontSize: 19,
    fontWeight: '600',
  },

  loginText: {
    textAlign: 'center',
    color: '#70809A',
    fontSize: 17,
  },

  loginGreen: {
    color: '#00E676',
    fontWeight: '700',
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
    paddingHorizontal: 18,
    paddingVertical: 10,
    marginHorizontal: 5,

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
    fontWeight: '600',
  },
});