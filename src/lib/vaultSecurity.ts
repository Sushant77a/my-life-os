import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const PIN_KEY = 'my_life_os_vault_pin_v1';
const BIOMETRIC_PREF_KEY = '@my_life_os/biometric_enabled_v1';
export const DEFAULT_DEMO_PIN = '1234';

export interface BiometricCapability {
  available: boolean;
  label: string;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  if (Platform.OS === 'web') {
    return { available: false, label: 'Biometrics' };
  }
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !isEnrolled) {
      return { available: false, label: 'Biometrics' };
    }
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
    const hasFace = types.includes(
      LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION
    );
    const hasFinger = types.includes(
      LocalAuthentication.AuthenticationType.FINGERPRINT
    );
    const label = hasFace
      ? Platform.OS === 'ios'
        ? 'Face ID'
        : 'Face Unlock'
      : hasFinger
        ? Platform.OS === 'ios'
          ? 'Touch ID'
          : 'Fingerprint'
        : 'Biometrics';
    return { available: true, label };
  } catch {
    return { available: false, label: 'Biometrics' };
  }
}

export async function authenticateWithBiometrics(
  promptMessage = 'Unlock My Life OS'
): Promise<{ success: boolean; error?: string }> {
  if (Platform.OS === 'web') {
    return { success: false, error: 'Biometrics unavailable on web' };
  }
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Use PIN',
      disableDeviceFallback: true,
    });
    if (result.success) {
      return { success: true };
    }
    return {
      success: false,
      error: result.error === 'user_cancel' ? undefined : 'Biometric check cancelled',
    };
  } catch {
    return { success: false, error: 'Biometric authentication failed' };
  }
}

export async function getStoredPin(): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem(PIN_KEY);
    }
    return await SecureStore.getItemAsync(PIN_KEY);
  } catch {
    return null;
  }
}

export async function savePin(pin: string): Promise<void> {
  if (!/^\d{4}$/.test(pin)) {
    throw new Error('PIN must be exactly 4 digits.');
  }
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(PIN_KEY, pin);
    return;
  }
  await SecureStore.setItemAsync(PIN_KEY, pin, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function verifyPin(input: string): Promise<boolean> {
  const stored = await getStoredPin();
  const expected = stored ?? DEFAULT_DEMO_PIN;
  return input === expected;
}

export async function loadBiometricPref(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(BIOMETRIC_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export async function saveBiometricPref(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(BIOMETRIC_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}
