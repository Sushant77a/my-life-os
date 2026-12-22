import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bell,
  Camera,
  Cloud,
  CloudOff,
  CloudUpload,
  Download,
  Fingerprint,
  KeyRound,
  Lock,
  LogOut,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react-native';
import { useGoogleDriveConnect } from '@/hooks/useGoogleDriveConnect';
import { usePhotoMoments } from '@/hooks/usePhotoMoments';
import {
  DEFAULT_DEMO_PIN,
  getBiometricCapability,
  type BiometricCapability,
} from '@/lib/vaultSecurity';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

export default function SettingsModal() {
  const router = useRouter();
  const {
    syncMode,
    firebaseConfigured,
    ownerUid,
    ownerEmail,
    signOutOwner,
    lockVault,
    vaultSettings,
    updatePin,
    setBiometricEnabled,
    updateNotifications,
    exportBackup,
    resetDemoVault,
  } = useLifeOs();

  const [bio, setBio] = useState<BiometricCapability>({
    available: false,
    label: 'Biometrics',
  });
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinFeedback, setPinFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [driveFeedback, setDriveFeedback] = useState<string | null>(null);
  const [resetFeedback, setResetFeedback] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [syncingDrive, setSyncingDrive] = useState(false);

  const {
    moments,
    unsyncedCount,
    driveToken,
    driveConfigured,
    driveConnected,
    setDriveToken,
    disconnectDrive,
    syncAllPending,
  } = usePhotoMoments();

  const driveAuth = useGoogleDriveConnect((token) => {
    setDriveToken(token);
    setDriveFeedback(
      `Connected Google Drive${token.email ? ` (${token.email})` : ''}.`
    );
  });

  useEffect(() => {
    void getBiometricCapability().then(setBio);
  }, []);

  const handleSavePin = async () => {
    setPinFeedback(null);
    if (!/^\d{4}$/.test(newPin)) {
      setPinFeedback({ ok: false, text: 'Enter exactly 4 numeric digits.' });
      return;
    }
    if (newPin !== confirmPin) {
      setPinFeedback({ ok: false, text: 'PIN confirmation does not match.' });
      return;
    }
    try {
      await updatePin(newPin);
      setNewPin('');
      setConfirmPin('');
      setPinFeedback({
        ok: true,
        text: '4-digit PIN saved securely on device.',
      });
    } catch (err) {
      setPinFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to save PIN.',
      });
    }
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    setExportFeedback(null);
    try {
      const res = await exportBackup();
      setExportFeedback(res.message);
    } finally {
      setExporting(false);
    }
  };

  const handleToggleWeekly = async (value: boolean) => {
    const notice = await updateNotifications({ weeklyCheckinReminder: value });
    setNotifFeedback(notice ?? null);
  };

  const handleToggleMonthly = async (value: boolean) => {
    const notice = await updateNotifications({ monthEndReportReminder: value });
    setNotifFeedback(notice ?? null);
  };

  const handleResetDemo = async () => {
    await resetDemoVault();
    setResetFeedback('Restored default demo snapshot.');
    setTimeout(() => setResetFeedback(null), 2500);
  };

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top', 'bottom']}>
      {/* Modal Header */}
      <View className="px-5 py-3.5 border-b border-hairline flex-row items-center justify-between">
        <View>
          <Text className="text-ink text-lg font-semibold">
            Vault & Settings
          </Text>
          <Text className="text-muted text-xs">
            Privacy, reminders, and full data ownership
          </Text>
        </View>
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Close settings"
          className="w-9 h-9 rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
        >
          <X size={17} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 py-5 gap-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Sync & Account Card */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2.5">
              {syncMode === 'firebase' ? (
                <Cloud size={17} color={COLORS.positive} />
              ) : (
                <CloudOff size={17} color={COLORS.accent} />
              )}
              <Text className="text-ink text-sm font-semibold">
                {syncMode === 'firebase'
                  ? 'Firebase Cloud Vault Connected'
                  : 'Local Offline Vault (Demo Mode)'}
              </Text>
            </View>
          </View>

          {syncMode === 'firebase' ? (
            <View className="gap-2">
              <Text className="text-muted text-xs leading-5">
                Signed in as{' '}
                <Text className="text-ink">{ownerEmail ?? 'Owner'}</Text> · UID{' '}
                <Text className="text-ink" style={TABULAR_NUMS}>
                  {ownerUid?.slice(0, 10)}...
                </Text>
              </Text>
              <Pressable
                onPress={async () => {
                  await signOutOwner();
                  router.back();
                }}
                className="flex-row items-center justify-center gap-2 py-2.5 rounded-xl bg-obsidian border border-hairline active:opacity-75"
              >
                <LogOut size={14} color={COLORS.risk} />
                <Text
                  className="text-xs font-semibold"
                  style={{ color: COLORS.risk }}
                >
                  Sign Out Owner Account
                </Text>
              </Pressable>
            </View>
          ) : (
            <Text className="text-muted text-xs leading-5">
              {firebaseConfigured
                ? 'Firebase keys detected. Sign in with your owner UID to sync offline changes to Cloud Firestore.'
                : 'Add your Firebase Spark keys and EXPO_PUBLIC_OWNER_UID in .env to enable encrypted single-user cloud sync.'}
            </Text>
          )}
        </View>

        {/* Privacy & Biometric Lock */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-4">
          <View className="flex-row items-center gap-2">
            <ShieldCheck size={16} color={COLORS.accent} />
            <Text className="text-ink text-sm font-semibold">
              Privacy & Vault Lock
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-2.5 flex-1">
              <Fingerprint size={17} color={COLORS.textSecondary} />
              <View className="flex-1">
                <Text className="text-ink text-sm font-medium">
                  {bio.available ? `Unlock with ${bio.label}` : 'Biometric Unlock'}
                </Text>
                <Text className="text-muted text-xs">
                  {bio.available
                    ? 'Prompt automatically when opening the vault'
                    : 'Available on Face ID / Touch ID / Android devices'}
                </Text>
              </View>
            </View>
            <Switch
              value={vaultSettings.biometricEnabled}
              onValueChange={(val) => void setBiometricEnabled(val)}
              trackColor={{ false: COLORS.border, true: COLORS.accentSoft }}
              thumbColor={
                vaultSettings.biometricEnabled
                  ? COLORS.accent
                  : COLORS.textMuted
              }
            />
          </View>

          <View className="h-[1px] bg-hairline" />

          {/* 4-Digit PIN Setup */}
          <View className="gap-2.5">
            <View className="flex-row items-center gap-2">
              <KeyRound size={15} color={COLORS.textSecondary} />
              <Text className="text-ink text-sm font-medium">
                {vaultSettings.hasPin
                  ? 'Change 4-Digit Fallback PIN'
                  : `Set Custom 4-Digit PIN (Default: ${DEFAULT_DEMO_PIN})`}
              </Text>
            </View>

            <View className="flex-row gap-2.5 w-full">
              <TextInput
                value={newPin}
                onChangeText={(v) => setNewPin(v.replace(/\D/g, '').slice(0, 4))}
                placeholder="New PIN"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                className="flex-1 min-w-0 rounded-xl bg-obsidian border border-hairline px-3 py-2.5 text-ink text-sm"
                style={[TABULAR_NUMS, { minWidth: 0 }]}
              />
              <TextInput
                value={confirmPin}
                onChangeText={(v) =>
                  setConfirmPin(v.replace(/\D/g, '').slice(0, 4))
                }
                placeholder="Confirm PIN"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                className="flex-1 min-w-0 rounded-xl bg-obsidian border border-hairline px-3 py-2.5 text-ink text-sm"
                style={[TABULAR_NUMS, { minWidth: 0 }]}
              />
            </View>

            {pinFeedback && (
              <Text
                className="text-xs"
                style={{
                  color: pinFeedback.ok ? COLORS.positive : COLORS.risk,
                }}
              >
                {pinFeedback.text}
              </Text>
            )}

            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => void handleSavePin()}
                className="flex-1 py-2.5 rounded-xl items-center justify-center active:opacity-85"
                style={{ backgroundColor: COLORS.accentSoft }}
              >
                <Text
                  className="text-xs font-semibold"
                  style={{ color: COLORS.accent }}
                >
                  Save PIN to Secure Store
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  router.back();
                  lockVault();
                }}
                className="flex-row items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-obsidian border border-hairline active:opacity-75"
              >
                <Lock size={13} color={COLORS.textSecondary} />
                <Text className="text-ink text-xs font-medium">Lock Now</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Optional Reminders */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-4">
          <View className="flex-row items-center gap-2">
            <Bell size={16} color={COLORS.opportunity} />
            <Text className="text-ink text-sm font-semibold">
              Gentle Reminders (Optional)
            </Text>
          </View>

          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-ink text-sm font-medium">
                Sunday Check-in Reminder
              </Text>
              <Text className="text-muted text-xs">
                Sundays at 6:30 PM · 60-second reflection prompt
              </Text>
            </View>
            <Switch
              value={vaultSettings.notifications.weeklyCheckinReminder}
              onValueChange={(v) => void handleToggleWeekly(v)}
              trackColor={{ false: COLORS.border, true: COLORS.accentSoft }}
              thumbColor={
                vaultSettings.notifications.weeklyCheckinReminder
                  ? COLORS.accent
                  : COLORS.textMuted
              }
            />
          </View>

          <View className="h-[1px] bg-hairline" />

          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-1">
              <Text className="text-ink text-sm font-medium">
                Month-End Report Card
              </Text>
              <Text className="text-muted text-xs">
                28th of each month at 7:00 PM · Review deltas & focus
              </Text>
            </View>
            <Switch
              value={vaultSettings.notifications.monthEndReportReminder}
              onValueChange={(v) => void handleToggleMonthly(v)}
              trackColor={{ false: COLORS.border, true: COLORS.accentSoft }}
              thumbColor={
                vaultSettings.notifications.monthEndReportReminder
                  ? COLORS.accent
                  : COLORS.textMuted
              }
            />
          </View>

          {notifFeedback && (
            <Text className="text-muted text-xs leading-4">{notifFeedback}</Text>
          )}
        </View>

        {/* Google Drive Photo Backup */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2">
              <Camera size={16} color={COLORS.opportunity} />
              <Text className="text-ink text-sm font-semibold">
                Google Drive Photo Backup
              </Text>
            </View>
            <Text className="text-muted text-[11px]" style={TABULAR_NUMS}>
              {moments.length} photo{moments.length === 1 ? '' : 's'}
            </Text>
          </View>

          <Text className="text-muted text-xs leading-5">
            {driveConnected
              ? `Connected${driveToken?.email ? ` to ${driveToken.email}` : ''}. Photos are saved privately inside My Drive / My Life OS / Photos/<YYYY-MM> using the narrow drive.file scope.`
              : driveConfigured
                ? 'Connect your Google Account to automatically back up compressed Photo Moments into monthly folders on your own Google Drive.'
                : 'Add your Google OAuth client IDs to .env (see README) to enable automatic Google Drive backup. Until then, photos stay safely on device.'}
          </Text>

          {driveConnected ? (
            <View className="flex-row gap-2.5">
              {unsyncedCount > 0 && (
                <Pressable
                  onPress={async () => {
                    if (syncingDrive) return;
                    setSyncingDrive(true);
                    setDriveFeedback(null);
                    try {
                      const res = await syncAllPending();
                      setDriveFeedback(
                        `Synced ${res.synced} photo${res.synced === 1 ? '' : 's'}` +
                          (res.failed > 0 ? ` (${res.failed} failed).` : '.')
                      );
                    } finally {
                      setSyncingDrive(false);
                    }
                  }}
                  disabled={syncingDrive}
                  className="flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-1.5 active:opacity-85"
                  style={{ backgroundColor: COLORS.accentSoft }}
                >
                  <CloudUpload size={14} color={COLORS.accent} />
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: COLORS.accent }}
                  >
                    {syncingDrive
                      ? 'Syncing...'
                      : `Sync ${unsyncedCount} Pending`}
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={() => {
                  router.back();
                  router.push('/moments');
                }}
                className="flex-1 py-2.5 rounded-xl bg-obsidian border border-hairline items-center justify-center active:opacity-75"
              >
                <Text className="text-ink text-xs font-medium">
                  Open Gallery
                </Text>
              </Pressable>

              <Pressable
                onPress={async () => {
                  await disconnectDrive();
                  setDriveFeedback(
                    'Disconnected Google Drive. Local photos remain on device.'
                  );
                }}
                className="px-3.5 py-2.5 rounded-xl bg-obsidian border border-hairline items-center justify-center active:opacity-75"
              >
                <Text
                  className="text-xs font-medium"
                  style={{ color: COLORS.risk }}
                >
                  Disconnect
                </Text>
              </Pressable>
            </View>
          ) : (
            <View className="flex-row gap-2.5">
              {driveConfigured && (
                <Pressable
                  onPress={() => void driveAuth.connect()}
                  disabled={driveAuth.connecting || !driveAuth.ready}
                  className="flex-1 py-2.5 rounded-xl items-center justify-center active:opacity-85"
                  style={{ backgroundColor: COLORS.opportunitySoft }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: COLORS.opportunity }}
                  >
                    {driveAuth.connecting
                      ? 'Connecting...'
                      : 'Connect Google Drive'}
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={() => {
                  router.back();
                  router.push('/moments');
                }}
                className="flex-1 py-2.5 rounded-xl bg-obsidian border border-hairline items-center justify-center active:opacity-75"
              >
                <Text className="text-ink text-xs font-medium">
                  Open Photo Moments
                </Text>
              </Pressable>
            </View>
          )}

          {(driveFeedback || driveAuth.error) && (
            <Text
              className="text-xs leading-4"
              style={{
                color: driveAuth.error ? COLORS.warning : COLORS.positive,
              }}
            >
              {driveAuth.error ?? driveFeedback}
            </Text>
          )}
        </View>

        {/* Data Ownership */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5">
          <Text className="text-ink text-sm font-semibold">
            Data Ownership & Backup
          </Text>
          <Text className="text-muted text-xs leading-5">
            Your entire vault—life areas, check-ins, versioned SWOT archives,
            goals, and monthly reports—exports cleanly as portable JSON in one
            tap.
          </Text>

          <Pressable
            onPress={() => void handleExport()}
            disabled={exporting}
            className="w-full py-3 rounded-xl flex-row items-center justify-center gap-2 active:opacity-85"
            style={{ backgroundColor: COLORS.accent }}
          >
            <Download size={15} color={COLORS.bg} strokeWidth={2.4} />
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.bg }}
            >
              {exporting ? 'Preparing Backup...' : 'Export Data (JSON)'}
            </Text>
          </Pressable>

          {exportFeedback && (
            <Text
              className="text-xs text-center"
              style={{ color: COLORS.positive }}
            >
              {exportFeedback}
            </Text>
          )}

          {syncMode === 'demo' && (
            <View className="pt-1 gap-2">
              <Pressable
                onPress={() => void handleResetDemo()}
                className="w-full py-2.5 rounded-xl bg-obsidian border border-hairline flex-row items-center justify-center gap-2 active:opacity-75"
              >
                <RotateCcw size={13} color={COLORS.textSecondary} />
                <Text className="text-muted text-xs font-medium">
                  Reset Local Demo Dataset
                </Text>
              </Pressable>
              {resetFeedback && (
                <Text className="text-muted text-xs text-center">
                  {resetFeedback}
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
