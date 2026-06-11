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
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';
import { registerUser } from '../../api/auth';
import { loginWithGoogle, loginWithMicrosoft } from '../../api/auth.oauth';

const RegisterScreen = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [agree, setAgree] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return 'Please enter a valid email address';
    }
    return '';
  };

  const validatePassword = (password: string) => {
    const minLength = /.{6,}/;
    const upperCase = /[A-Z]/;
    const lowerCase = /[a-z]/;
    const number = /[0-9]/;
    const specialChar = /[!@#$%^&*(),.?":{}|<>]/;

    if (!minLength.test(password)) {
      return 'Password must be at least 6 characters';
    }
    if (!upperCase.test(password)) {
      return 'Password must include at least 1 uppercase letter';
    }
    if (!lowerCase.test(password)) {
      return 'Password must include at least 1 lowercase letter';
    }
    if (!number.test(password)) {
      return 'Password must include at least 1 number';
    }
    if (!specialChar.test(password)) {
      return 'Password must include at least 1 special character';
    }

    return '';
  };

  const validatePhone = (phone: string) => {
    const clean = phone.replace(/\D/g, '');
    if (clean.length !== 10) {
      return 'Phone number must be exactly 10 digits';
    }
    return '';
  };

  const getValidationError = () => {
    if (!name.trim()) return 'Name is required';

    if (!email.trim()) return 'Email is required';
    const emailError = validateEmail(email);
    if (emailError) return emailError;

    if (!password) return 'Password is required';

    const passError = validatePassword(password);
    if (passError) return passError;

    if (!confirmPassword) return 'Confirm password is required';

    if (password !== confirmPassword) return 'Passwords do not match';

    if (!phone.trim()) return 'Phone number is required';

    const phoneError = validatePhone(phone);
    if (phoneError) return phoneError;

    if (!agree) return 'Please accept Terms & Conditions';

    return '';
  };

  const handleRegister = async () => {
    const error = getValidationError();

    if (error) {
      Toast.show({
        type: 'error',
        text1: error,
      });
      return;
    }

    try {
      setIsSubmitting(true);

      await registerUser({
        fullName: name.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        phoneNumber: phone.trim(),
        acceptedTerms: agree,
      });

      Toast.show({
        type: 'success',
        text1: 'Registration Successful 🎉',
      });

      navigation.navigate('Login');
    } catch (error: any) {
      console.log('FULL ERROR:', error?.response?.data);

      const data = error?.response?.data;

      const message =
        data?.message ||
        data?.error ||
        data?.errors?.[0]?.message ||
        data?.errors?.[0] ||
        error?.message ||
        'Something went wrong';

      Toast.show({
        type: 'error',
        text1: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar backgroundColor="#F2F4F7" barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* TOP SECTION */}
        <View style={styles.topSection}>
          <View style={styles.logoContainer}>
            <Icon name="battery-charging" size={34} color="#00E676" />
          </View>

          <Text style={styles.logoTitle}>BMS</Text>

          <Text style={styles.logoSubtitle}>BATTERY MANAGEMENT SYSTEM</Text>

          <Text style={styles.description}>
            Monitor, Protect and Optimize your battery{'\n'}
            performance in real-time.
          </Text>
        </View>

        {/* FORM SECTION */}
        <View style={styles.formSection}>
          <Text style={styles.heading}>Create Account 🎉</Text>

          <Text style={styles.headingSub}>Join and start learning today.</Text>

          {/* NAME */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Name</Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="admin"
              placeholderTextColor="#A1AEC4"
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
              placeholderTextColor="#A1AEC4"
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
                placeholderTextColor="#A1AEC4"
                secureTextEntry={!showPassword}
                style={styles.passwordInput}
              />

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowPassword(!showPassword)}
              >
                <Icon
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color="#000"
                />
              </TouchableOpacity>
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
                placeholderTextColor="#A1AEC4"
                secureTextEntry={!showConfirmPassword}
                style={styles.passwordInput}
              />

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Icon
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={24}
                  color="#000"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* PHONE */}
          <View style={styles.fieldContainer}>
            <Text style={styles.label}>Phone Number</Text>

            <TextInput
              value={phone}
              onChangeText={text => {
                setPhone(text);
                if (text) setPhoneError('');
              }}
              onBlur={() => validatePhone(phone)}
              placeholder="Enter your phone number"
              placeholderTextColor="#A1AEC4"
              keyboardType="phone-pad"
              style={[styles.input, phoneError && styles.inputError]}
            />
            {phoneError ? (
              <Text style={styles.errorText}>{phoneError}</Text>
            ) : null}
          </View>

          {/* TERMS */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.termsContainer}
            onPress={() => setAgree(!agree)}
          >
            <View style={[styles.checkbox, agree && styles.checkboxActive]}>
              {agree && <Icon name="check" size={18} color="#FFF" />}
            </View>

            <Text style={styles.termsText}>
              I agree to the Terms & Condition
            </Text>
          </TouchableOpacity>

          {/* BUTTON */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[
              styles.signUpButton,
              isSubmitting && styles.signUpButtonDisabled,
            ]}
            onPress={handleRegister}
            disabled={isSubmitting}
          >
            <Text style={styles.signUpText}>
              {isSubmitting ? 'REGISTERING...' : 'SIGN UP'}
            </Text>
          </TouchableOpacity>

          {/* DIVIDER */}
          <View style={styles.dividerRow}>
            <View style={styles.line} />

            <Text style={styles.orText}>OR</Text>

            <View style={styles.line} />
          </View>

          {/* GOOGLE */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.googleButton}
            onPress={async () => {
              try {
                await loginWithGoogle();
              } catch (e) {
                Toast.show({
                  type: 'error',
                  text1: 'Google login failed',
                });
              }
            }}
          >
            <MaterialCommunityIcons
              name="google"
              size={26}
              color="#EA4335"
              style={{ marginRight: 14 }}
            />
            <Text style={styles.googleText}>Google</Text>
          </TouchableOpacity>

          {/* MICROSOFT */}
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.googleButton, { marginBottom: 65 }]}
            onPress={async () => {
              try {
                await loginWithMicrosoft();
              } catch (e) {
                Toast.show({
                  type: 'error',
                  text1: 'Microsoft login failed',
                });
              }
            }}
          >
            <MaterialCommunityIcons
              name="microsoft"
              size={26}
              color="#0078D4"
              style={{ marginRight: 14 }}
            />
            <Text style={styles.googleText}>Microsoft</Text>
          </TouchableOpacity>

          {/* LOGIN */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginText}>
              Already have an account?
              <Text style={styles.loginGreen}> Log In</Text>
            </Text>
          </TouchableOpacity>

          {/* BOTTOM PILLS */}
          <View style={styles.bottomPills}>
            <View style={styles.pill}>
              <View style={styles.greenDot} />
              <Text style={styles.pillText}>Real-time</Text>
            </View>

            <View style={styles.pill}>
              <View style={styles.greenDot} />
              <Text style={styles.pillText}>Smart Alerts</Text>
            </View>

            <View style={styles.pill}>
              <View style={styles.greenDot} />
              <Text style={styles.pillText}>Analytics</Text>
            </View>
          </View>

          {/* FOOTER */}
          <Text style={styles.footerText}>
            © 2025 BMS Platform. All rights reserved.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default RegisterScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },

  scrollContent: {
    paddingBottom: 40,
  },

  topSection: {
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    paddingTop: 58,
    paddingBottom: 58,
  },

  logoContainer: {
    width: 98,
    height: 98,
    borderRadius: 28,
    borderWidth: 1.7,
    borderColor: '#00E676',
    backgroundColor: '#EAF7F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 26,
  },

  logoTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#071126',
    marginBottom: 6,
    letterSpacing: -1,
  },

  logoSubtitle: {
    fontSize: 13,
    color: '#74829C',
    letterSpacing: 4,
    fontWeight: '600',
  },

  description: {
    marginTop: 30,
    textAlign: 'center',
    fontSize: 17,
    color: '#55657F',
    lineHeight: 30,
    paddingHorizontal: 40,
    fontWeight: '500',
  },

  formSection: {
    paddingHorizontal: 28,
    paddingTop: 34,
  },

  heading: {
    textAlign: 'center',
    fontSize: 36,
    fontWeight: '900',
    color: '#071126',
  },

  headingSub: {
    textAlign: 'center',
    fontSize: 17,
    color: '#73819A',
    marginTop: 12,
    marginBottom: 44,
    fontWeight: '500',
  },

  fieldContainer: {
    marginBottom: 28,
  },

  label: {
    color: '#4F5F79',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },

  input: {
    height: 68,
    borderWidth: 1.3,
    borderColor: '#D8DEE7',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    fontSize: 17,
    color: '#111',
    fontWeight: '500',
  },

  inputError: {
    borderColor: '#FF6B6B',
  },

  errorText: {
    color: '#FF6B6B',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 6,
  },

  passwordBox: {
    height: 68,
    borderWidth: 1.3,
    borderColor: '#D8DEE7',
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  passwordInput: {
    flex: 1,
    fontSize: 17,
    color: '#111',
    fontWeight: '500',
  },

  termsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 36,
  },

  checkbox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1D7CF2',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    backgroundColor: '#FFF',
  },

  checkboxActive: {
    backgroundColor: '#1D7CF2',
  },

  termsText: {
    color: '#4C57E6',
    fontSize: 17,
    fontWeight: '500',
  },

  signUpButton: {
    height: 72,
    backgroundColor: '#00E676',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 54,

    shadowColor: '#00E676',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },

  signUpButtonDisabled: {
    backgroundColor: '#A8D5BA',
    opacity: 0.7,
    shadowOpacity: 0.1,
  },

  signUpText: {
    color: '#000',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 0.5,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 42,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#E1E5EC',
  },

  orText: {
    marginHorizontal: 24,
    color: '#9AA7BC',
    fontSize: 16,
    fontWeight: '700',
  },

  googleButton: {
    height: 70,
    borderWidth: 1.3,
    borderColor: '#00E676',
    borderRadius: 18,
    backgroundColor: '#FFF',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 46,
  },

  googleText: {
    color: '#52627C',
    fontSize: 18,
    fontWeight: '600',
  },

  loginText: {
    textAlign: 'center',
    color: '#71819B',
    fontSize: 16,
    marginBottom: 48,
    fontWeight: '500',
  },

  loginGreen: {
    color: '#00E676',
    fontWeight: '700',
  },

  bottomPills: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 46,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDE2EA',
    borderRadius: 50,
    paddingHorizontal: 16,
    paddingVertical: 10,

    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },

  greenDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#00E676',
    marginRight: 8,
  },

  pillText: {
    color: '#55657F',
    fontSize: 14,
    fontWeight: '600',
  },

  footerText: {
    textAlign: 'center',
    color: '#A4B0C2',
    fontSize: 14,
    marginBottom: 10,
  },
});
