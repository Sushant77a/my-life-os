import '../global.css';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { OwnerAuthGate } from '@/components/OwnerAuthGate';
import { VaultLockGate } from '@/components/VaultLockGate';
import { LifeOsProvider, useLifeOs } from '@/store/LifeOsContext';
import { COLORS } from '@/theme/tokens';

function RootNavigator() {
  const { hydrated, requiresSignIn, isVaultLocked } = useLifeOs();

  if (!hydrated) {
    return (
      <View className="flex-1 bg-obsidian items-center justify-center">
        <ActivityIndicator size="small" color={COLORS.accent} />
      </View>
    );
  }

  if (requiresSignIn) {
    return <OwnerAuthGate />;
  }

  if (isVaultLocked) {
    return <VaultLockGate />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.bg },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="checkin"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="settings"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
      <Stack.Screen
        name="moments"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LifeOsProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </LifeOsProvider>
    </SafeAreaProvider>
  );
}
