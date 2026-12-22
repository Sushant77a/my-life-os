import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { Delete, Fingerprint, Lock, ShieldCheck } from 'lucide-react-native';
import {
  DEFAULT_DEMO_PIN,
  authenticateWithBiometrics,
  getBiometricCapability,
  verifyPin,
  type BiometricCapability,
} from '@/lib/vaultSecurity';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['bio', '0', 'del'],
] as const;

export function VaultLockGate() {
  const { unlockVault, vaultSettings } = useLifeOs();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [bio, setBio] = useState<BiometricCapability>({
    available: false,
    label: 'Biometrics',
  });
  const [checkingBio, setCheckingBio] = useState(false);

  const triggerBiometricUnlock = useCallback(async () => {
    if (checkingBio) return;
    setCheckingBio(true);
    setError(null);
    try {
      const result = await authenticateWithBiometrics('Unlock My Life OS');
      if (result.success) {
        unlockVault();
      } else if (result.error) {
        setError(result.error);
      }
    } finally {
      setCheckingBio(false);
    }
  }, [checkingBio, unlockVault]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const capability = await getBiometricCapability();
      if (!mounted) return;
      setBio(capability);
      if (capability.available && vaultSettings.biometricEnabled) {
        const result = await authenticateWithBiometrics('Unlock My Life OS');
        if (mounted && result.success) {
          unlockVault();
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [unlockVault, vaultSettings.biometricEnabled]);

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4) return;
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync().catch(() => undefined);
    }
    setError(null);
    const nextPin = pin + digit;
    setPin(nextPin);

    if (nextPin.length === 4) {
      const ok = await verifyPin(nextPin);
      if (ok) {
        if (Platform.OS !== 'web') {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => undefined);
        }
        setPin('');
        unlockVault();
      } else {
        if (Platform.OS !== 'web') {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Error
          ).catch(() => undefined);
        }
        setError('Incorrect PIN. Please try again.');
        setTimeout(() => setPin(''), 220);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  return (
    <SafeAreaView className="flex-1 bg-obsidian">
      <View className="flex-1 justify-between px-6 py-10 max-w-md w-full self-center">
        {/* Top Vault Emblem */}
        <View className="items-center mt-6 gap-3">
          <View
            className="w-16 h-16 rounded-2xl items-center justify-center border"
            style={{
              backgroundColor: COLORS.accentSoft,
              borderColor: COLORS.accentBorder,
            }}
          >
            <Lock size={26} color={COLORS.accent} strokeWidth={1.9} />
          </View>

          <Text className="text-ink text-2xl font-semibold tracking-tight mt-1">
            My Life OS
          </Text>
          <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-hairline">
            <ShieldCheck size={12} color={COLORS.positive} />
            <Text className="text-muted text-xs font-medium">
              Private Single-User Vault
            </Text>
          </View>
        </View>

        {/* PIN Indicators */}
        <View className="items-center gap-4">
          <Text className="text-muted text-xs uppercase tracking-widest">
            Enter 4-digit PIN
          </Text>

          <View className="flex-row items-center gap-4">
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <View
                  key={idx}
                  className="w-4 h-4 rounded-full border"
                  style={{
                    backgroundColor: filled ? COLORS.accent : 'transparent',
                    borderColor: error
                      ? COLORS.risk
                      : filled
                        ? COLORS.accent
                        : COLORS.textMuted,
                  }}
                />
              );
            })}
          </View>

          <View className="min-h-[20px] items-center justify-center">
            {error ? (
              <Text className="text-xs font-medium" style={{ color: COLORS.risk }}>
                {error}
              </Text>
            ) : !vaultSettings.hasPin ? (
              <Text className="text-subtle text-xs">
                Default PIN: {DEFAULT_DEMO_PIN} · Customize anytime in Settings
              </Text>
            ) : (
              <Text className="text-subtle text-xs">
                Locked on device · Zero cloud telemetry
              </Text>
            )}
          </View>
        </View>

        {/* Numeric Keypad */}
        <View className="gap-3.5 items-center mb-4">
          {KEYPAD_ROWS.map((row, rIdx) => (
            <View key={rIdx} className="flex-row gap-5">
              {row.map((key) => {
                if (key === 'bio') {
                  if (!bio.available || !vaultSettings.biometricEnabled) {
                    return <View key={key} className="w-[74px] h-[74px]" />;
                  }
                  return (
                    <Pressable
                      key={key}
                      onPress={() => void triggerBiometricUnlock()}
                      accessibilityLabel={`Unlock with ${bio.label}`}
                      className="w-[74px] h-[74px] rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
                    >
                      <Fingerprint size={26} color={COLORS.accent} />
                    </Pressable>
                  );
                }

                if (key === 'del') {
                  return (
                    <Pressable
                      key={key}
                      onPress={handleBackspace}
                      accessibilityLabel="Delete last digit"
                      className="w-[74px] h-[74px] rounded-full items-center justify-center active:opacity-60"
                    >
                      <Delete size={22} color={COLORS.textSecondary} />
                    </Pressable>
                  );
                }

                return (
                  <Pressable
                    key={key}
                    onPress={() => void handleDigit(key)}
                    accessibilityRole="button"
                    accessibilityLabel={`Digit ${key}`}
                    className="w-[74px] h-[74px] rounded-full bg-surface border border-hairline items-center justify-center active:bg-surfaceElevated"
                  >
                    <Text
                      className="text-ink text-2xl font-medium"
                      style={TABULAR_NUMS}
                    >
                      {key}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ))}

          {bio.available && vaultSettings.biometricEnabled && (
            <Pressable
              onPress={() => void triggerBiometricUnlock()}
              className="mt-2 px-4 py-2 rounded-full active:opacity-75"
            >
              <Text
                className="text-xs font-semibold"
                style={{ color: COLORS.accent }}
              >
                Use {bio.label}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
