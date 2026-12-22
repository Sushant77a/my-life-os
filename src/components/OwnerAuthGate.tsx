import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { KeyRound, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { getConfiguredOwnerUid } from '@/lib/firebase';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS } from '@/theme/tokens';

export function OwnerAuthGate() {
  const { signInOwner, authError, isSigningIn, continueInDemoMode } =
    useLifeOs();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const ownerUid = getConfiguredOwnerUid();

  const handleSubmit = async () => {
    if (!email.trim() || !password) return;
    await signInOwner(email, password);
  };

  return (
    <SafeAreaView className="flex-1 bg-obsidian">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerClassName="flex-grow justify-center px-6 py-10 max-w-md w-full self-center gap-6"
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center gap-3">
            <View
              className="w-16 h-16 rounded-2xl items-center justify-center border"
              style={{
                backgroundColor: COLORS.accentSoft,
                borderColor: COLORS.accentBorder,
              }}
            >
              <KeyRound size={26} color={COLORS.accent} strokeWidth={1.9} />
            </View>
            <Text className="text-ink text-2xl font-semibold tracking-tight">
              Owner Sign-in
            </Text>
            <Text className="text-muted text-sm text-center leading-5">
              Sign in with your single authorized Firebase account to sync your
              private vault across sessions.
            </Text>
          </View>

          <View className="rounded-2xl bg-surface border border-hairline p-5 gap-4">
            <View className="flex-row items-center gap-2 px-3 py-2 rounded-xl bg-obsidian border border-hairline">
              <ShieldCheck size={14} color={COLORS.positive} />
              <Text className="text-muted text-xs flex-1" numberOfLines={1}>
                Restricted to Owner UID:{' '}
                <Text className="text-ink font-medium">
                  {ownerUid
                    ? `${ownerUid.slice(0, 8)}...`
                    : 'Not set in .env'}
                </Text>
              </Text>
            </View>

            <View className="gap-1.5">
              <Text className="text-muted text-xs font-medium">Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@domain.com"
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm"
              />
            </View>

            <View className="gap-1.5">
              <Text className="text-muted text-xs font-medium">Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={COLORS.textMuted}
                secureTextEntry
                autoComplete="password"
                onSubmitEditing={() => void handleSubmit()}
                className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm"
              />
            </View>

            {authError ? (
              <View
                className="flex-row items-start gap-2 p-3 rounded-xl border"
                style={{
                  backgroundColor: COLORS.riskSoft,
                  borderColor: COLORS.riskBorder,
                }}
              >
                <ShieldAlert size={15} color={COLORS.risk} />
                <Text
                  className="text-xs leading-4 flex-1"
                  style={{ color: COLORS.risk }}
                >
                  {authError}
                </Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => void handleSubmit()}
              disabled={isSigningIn || !email.trim() || !password}
              className="w-full py-3.5 rounded-xl items-center justify-center active:opacity-85"
              style={{
                backgroundColor: COLORS.accent,
                opacity: isSigningIn || !email.trim() || !password ? 0.6 : 1,
              }}
            >
              {isSigningIn ? (
                <ActivityIndicator color={COLORS.bg} />
              ) : (
                <Text
                  className="text-sm font-semibold"
                  style={{ color: COLORS.bg }}
                >
                  Unlock Cloud Vault
                </Text>
              )}
            </Pressable>
          </View>

          <Pressable
            onPress={continueInDemoMode}
            className="py-2 items-center active:opacity-75"
          >
            <Text className="text-muted text-xs underline">
              Continue in local offline vault instead
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
