import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertCircle,
  Camera,
  Cloud,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  HardDrive,
  ImagePlus,
  Trash2,
  X,
} from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { useGoogleDriveConnect } from '@/hooks/useGoogleDriveConnect';
import { usePhotoMoments } from '@/hooks/usePhotoMoments';
import { formatMonthLabel } from '@/lib/analytics';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';
import type { PhotoMoment } from '@/types/lifeOs';

export default function MomentsModal() {
  const router = useRouter();
  const params = useLocalSearchParams<{ monthKey?: string }>();
  const { dataset, currentMonthKey, availableMonthKeys } = useLifeOs();

  const {
    moments,
    unsyncedCount,
    driveToken,
    driveConfigured,
    driveConnected,
    adding,
    busyId,
    setDriveToken,
    addMoment,
    syncMoment,
    syncAllPending,
    restoreMoment,
    updateCaption,
    deleteMoment,
  } = usePhotoMoments();

  const driveAuth = useGoogleDriveConnect((token) => {
    setDriveToken(token);
    setNotice(`Connected Google Drive${token.email ? ` (${token.email})` : ''}.`);
  });

  const [selectedMonth, setSelectedMonth] = useState(
    typeof params.monthKey === 'string' && params.monthKey
      ? params.monthKey
      : currentMonthKey
  );
  const [captionDraft, setCaptionDraft] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState<string | undefined>(
    undefined
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);

  // Full-screen preview modal
  const [previewMoment, setPreviewMoment] = useState<PhotoMoment | null>(null);
  const [previewCaption, setPreviewCaption] = useState('');

  useEffect(() => {
    if (previewMoment) {
      setPreviewCaption(previewMoment.caption);
    }
  }, [previewMoment]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>([...availableMonthKeys, selectedMonth]);
    moments.forEach((m) => set.add(m.monthKey));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [availableMonthKeys, moments, selectedMonth]);

  const filteredMoments = useMemo(
    () => moments.filter((m) => m.monthKey === selectedMonth),
    [moments, selectedMonth]
  );

  const areaLookup = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    dataset.lifeAreas.forEach((a) => {
      map[a.id] = { name: a.name, color: a.color };
    });
    return map;
  }, [dataset.lifeAreas]);

  const dismissModal = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleAdd = async (source: 'library' | 'camera') => {
    setNotice(null);
    const res = await addMoment({
      source,
      monthKey: selectedMonth,
      caption: captionDraft,
      areaId: selectedAreaId,
    });
    if (res.error) {
      setNotice(res.error);
      return;
    }
    if (res.moment) {
      setCaptionDraft('');
      setSelectedAreaId(undefined);
      setNotice(
        res.moment.syncStatus === 'synced'
          ? 'Saved locally and backed up to Google Drive.'
          : driveConnected
            ? 'Saved locally. Tap retry if Drive upload did not finish.'
            : 'Saved locally on device. Connect Google Drive to back it up.'
      );
    }
  };

  const handleSyncAll = async () => {
    if (syncingAll) return;
    setSyncingAll(true);
    setNotice(null);
    try {
      const res = await syncAllPending();
      if (res.synced === 0 && res.failed === 0) {
        setNotice('All local photos are already synced to Google Drive.');
      } else {
        setNotice(
          `Synced ${res.synced} photo${res.synced === 1 ? '' : 's'}` +
            (res.failed > 0 ? ` (${res.failed} failed).` : ' to Google Drive.')
        );
      }
    } finally {
      setSyncingAll(false);
    }
  };

  const handleSavePreviewCaption = async () => {
    if (!previewMoment) return;
    await updateCaption(previewMoment, previewCaption);
    setPreviewMoment({ ...previewMoment, caption: previewCaption.trim() });
    setNotice('Caption updated.');
  };

  const handleDelete = async (moment: PhotoMoment) => {
    setPreviewMoment(null);
    await deleteMoment(moment);
    setNotice(
      moment.driveFileId
        ? 'Removed from vault and moved to Google Drive Trash.'
        : 'Removed local photo.'
    );
  };

  const handleRestore = async (moment: PhotoMoment) => {
    setNotice(null);
    const res = await restoreMoment(moment);
    if (!res.ok) setNotice(res.error ?? 'Restore failed.');
    else setNotice('Restored photo from Google Drive.');
  };

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top', 'bottom']}>
      {/* Modal Header */}
      <View className="px-5 py-3.5 border-b border-hairline flex-row items-center justify-between">
        <View className="flex-1 min-w-0 pr-2">
          <Text className="text-ink text-lg font-semibold">Photo Moments</Text>
          <Text className="text-muted text-xs" numberOfLines={1}>
            {driveConnected
              ? `Synced to Google Drive${driveToken?.email ? ` · ${driveToken.email}` : ''}`
              : 'Stored privately on device · Drive optional'}
          </Text>
        </View>
        <Pressable
          onPress={dismissModal}
          accessibilityLabel="Close Photo Moments"
          className="w-9 h-9 rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
        >
          <X size={17} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 py-4 gap-5 pb-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Month Switcher */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2"
        >
          {monthOptions.map((key) => {
            const active = key === selectedMonth;
            const count = moments.filter((m) => m.monthKey === key).length;
            return (
              <Pressable
                key={key}
                onPress={() => setSelectedMonth(key)}
                className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full border"
                style={{
                  backgroundColor: active ? COLORS.accentSoft : COLORS.card,
                  borderColor: active ? COLORS.accent : COLORS.border,
                }}
              >
                <Text
                  className="text-xs font-semibold"
                  style={{
                    color: active ? COLORS.accent : COLORS.textSecondary,
                  }}
                >
                  {formatMonthLabel(key)}
                </Text>
                {count > 0 && (
                  <Text
                    className="text-[11px] font-medium"
                    style={[
                      TABULAR_NUMS,
                      {
                        color: active ? COLORS.accent : COLORS.textMuted,
                      },
                    ]}
                  >
                    {count}
                  </Text>
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Google Drive Sync Status Banner */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
              <View
                className="w-8 h-8 rounded-lg items-center justify-center shrink-0"
                style={{
                  backgroundColor: driveConnected
                    ? COLORS.positiveSoft
                    : COLORS.opportunitySoft,
                }}
              >
                <Cloud
                  size={15}
                  color={driveConnected ? COLORS.positive : COLORS.opportunity}
                />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-ink text-xs font-semibold" numberOfLines={1}>
                  {driveConnected
                    ? 'Google Drive Connected'
                    : driveConfigured
                      ? 'Back up to Google Drive'
                      : 'Google Drive Ready (add client ID in .env)'}
                </Text>
                <Text className="text-muted text-[11px]" numberOfLines={1}>
                  My Drive / My Life OS / Photos / {selectedMonth}
                </Text>
              </View>
            </View>

            {driveConnected ? (
              unsyncedCount > 0 ? (
                <Pressable
                  onPress={() => void handleSyncAll()}
                  disabled={syncingAll}
                  className="flex-row items-center gap-1 px-3 py-1.5 rounded-full active:opacity-80"
                  style={{ backgroundColor: COLORS.accentSoft }}
                >
                  {syncingAll ? (
                    <ActivityIndicator size="small" color={COLORS.accent} />
                  ) : (
                    <>
                      <CloudUpload size={12} color={COLORS.accent} />
                      <Text
                        className="text-[11px] font-semibold"
                        style={{ color: COLORS.accent }}
                      >
                        Sync {unsyncedCount}
                      </Text>
                    </>
                  )}
                </Pressable>
              ) : (
                <Text
                  className="text-[11px] font-semibold"
                  style={{ color: COLORS.positive }}
                >
                  All synced
                </Text>
              )
            ) : driveConfigured ? (
              <Pressable
                onPress={() => void driveAuth.connect()}
                disabled={driveAuth.connecting || !driveAuth.ready}
                className="px-3 py-1.5 rounded-full active:opacity-80"
                style={{ backgroundColor: COLORS.opportunitySoft }}
              >
                <Text
                  className="text-[11px] font-semibold"
                  style={{ color: COLORS.opportunity }}
                >
                  {driveAuth.connecting ? 'Connecting...' : 'Connect'}
                </Text>
              </Pressable>
            ) : null}
          </View>

          {driveAuth.error && (
            <Text className="text-xs" style={{ color: COLORS.warning }}>
              {driveAuth.error}
            </Text>
          )}
        </View>

        {/* Capture / Add Composer */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3">
          <Text className="text-muted text-xs font-semibold uppercase tracking-widest">
            Add to {formatMonthLabel(selectedMonth)}
          </Text>

          <TextInput
            value={captionDraft}
            onChangeText={setCaptionDraft}
            placeholder="Optional note or memory for this photo..."
            placeholderTextColor={COLORS.textMuted}
            className="rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-ink text-sm"
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {dataset.lifeAreas.map((area) => {
              const active = selectedAreaId === area.id;
              return (
                <Pressable
                  key={area.id}
                  onPress={() =>
                    setSelectedAreaId(active ? undefined : area.id)
                  }
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border"
                  style={{
                    backgroundColor: active ? COLORS.cardElevated : COLORS.bg,
                    borderColor: active ? area.color : COLORS.border,
                  }}
                >
                  <View
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: area.color }}
                  />
                  <Text
                    className="text-xs"
                    style={{
                      color: active ? COLORS.textPrimary : COLORS.textSecondary,
                    }}
                  >
                    {area.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View className="flex-row gap-2.5">
            <Pressable
              onPress={() => void handleAdd('library')}
              disabled={adding}
              className="flex-1 py-3 rounded-xl flex-row items-center justify-center gap-2 active:opacity-85"
              style={{ backgroundColor: COLORS.accent }}
            >
              {adding ? (
                <ActivityIndicator size="small" color={COLORS.bg} />
              ) : (
                <>
                  <ImagePlus size={15} color={COLORS.bg} strokeWidth={2.3} />
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: COLORS.bg }}
                  >
                    Choose Photo
                  </Text>
                </>
              )}
            </Pressable>

            {Platform.OS !== 'web' && (
              <Pressable
                onPress={() => void handleAdd('camera')}
                disabled={adding}
                className="flex-1 py-3 rounded-xl bg-obsidian border border-hairline flex-row items-center justify-center gap-2 active:opacity-75"
              >
                <Camera size={15} color={COLORS.textPrimary} />
                <Text className="text-ink text-xs font-semibold">
                  Take Photo
                </Text>
              </Pressable>
            )}
          </View>

          {notice && (
            <Text className="text-muted text-xs text-center leading-4">
              {notice}
            </Text>
          )}
        </View>

        {/* Gallery Grid */}
        {filteredMoments.length === 0 ? (
          <View className="rounded-2xl bg-surface border border-hairline p-8 items-center gap-2">
            <Camera size={24} color={COLORS.textMuted} />
            <Text className="text-ink text-sm font-medium">
              No photos for {formatMonthLabel(selectedMonth)} yet
            </Text>
            <Text className="text-muted text-xs text-center leading-5">
              Drop in progress shots, quiet moments, or month-end snapshots
              whenever you feel like it.
            </Text>
          </View>
        ) : (
          <View className="flex-row flex-wrap -mx-1.5">
            {filteredMoments.map((moment) => {
              const area = moment.areaId ? areaLookup[moment.areaId] : undefined;
              const isBusy = busyId === moment.id;

              return (
                <View key={moment.id} className="w-1/2 px-1.5 mb-3">
                  <Pressable
                    onPress={() => setPreviewMoment(moment)}
                    className="rounded-2xl bg-surface border border-hairline overflow-hidden active:opacity-85"
                  >
                    <View className="aspect-square bg-obsidian items-center justify-center">
                      {moment.localUri ? (
                        <Image
                          source={{ uri: moment.localUri }}
                          className="w-full h-full"
                          resizeMode="cover"
                        />
                      ) : (
                        <View className="items-center gap-1.5 px-3">
                          <CloudDownload size={22} color={COLORS.opportunity} />
                          <Text className="text-muted text-[11px] text-center">
                            Stored in Drive — tap to restore
                          </Text>
                        </View>
                      )}

                      {/* Status badge */}
                      <View
                        className="absolute top-2 right-2 px-2 py-1 rounded-full flex-row items-center gap-1"
                        style={{ backgroundColor: 'rgba(15, 17, 21, 0.8)' }}
                      >
                        {isBusy || moment.syncStatus === 'uploading' ? (
                          <ActivityIndicator size="small" color={COLORS.accent} />
                        ) : moment.syncStatus === 'synced' ? (
                          <Cloud size={11} color={COLORS.positive} />
                        ) : moment.syncStatus === 'error' ? (
                          <AlertCircle size={11} color={COLORS.warning} />
                        ) : (
                          <HardDrive size={11} color={COLORS.accent} />
                        )}
                      </View>
                    </View>

                    <View className="p-3 gap-1">
                      <Text
                        className="text-ink text-xs font-medium"
                        numberOfLines={1}
                      >
                        {moment.caption || moment.date}
                      </Text>
                      <View className="flex-row items-center justify-between">
                        <Text
                          className="text-subtle text-[10px]"
                          style={TABULAR_NUMS}
                        >
                          {moment.date}
                        </Text>
                        {area && (
                          <View className="flex-row items-center gap-1">
                            <View
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: area.color }}
                            />
                            <Text className="text-muted text-[10px]">
                              {area.name}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Full-Screen Preview & Actions Modal */}
      <Modal
        visible={Boolean(previewMoment)}
        animationType="fade"
        transparent
        onRequestClose={() => setPreviewMoment(null)}
      >
        <View
          className="flex-1 justify-center px-5 py-10"
          style={{ backgroundColor: 'rgba(9, 11, 15, 0.94)' }}
        >
          {previewMoment && (
            <View className="rounded-2xl bg-surface border border-hairline overflow-hidden max-w-md w-full self-center">
              <View className="px-4 py-3 border-b border-hairline flex-row items-center justify-between">
                <Text className="text-ink text-xs font-semibold" style={TABULAR_NUMS}>
                  {previewMoment.date} · {formatMonthLabel(previewMoment.monthKey)}
                </Text>
                <Pressable onPress={() => setPreviewMoment(null)} hitSlop={8}>
                  <X size={18} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              <View className="bg-obsidian aspect-square items-center justify-center">
                {previewMoment.localUri ? (
                  <Image
                    source={{ uri: previewMoment.localUri }}
                    className="w-full h-full"
                    resizeMode="contain"
                  />
                ) : (
                  <View className="items-center gap-3 p-6">
                    <Cloud size={30} color={COLORS.opportunity} />
                    <Text className="text-muted text-xs text-center">
                      This photo is safely backed up in Google Drive.
                    </Text>
                    {previewMoment.driveFileId && driveConnected && (
                      <Pressable
                        onPress={() => void handleRestore(previewMoment)}
                        className="flex-row items-center gap-2 px-4 py-2 rounded-full"
                        style={{ backgroundColor: COLORS.opportunitySoft }}
                      >
                        <CloudDownload size={14} color={COLORS.opportunity} />
                        <Text
                          className="text-xs font-semibold"
                          style={{ color: COLORS.opportunity }}
                        >
                          Download to Device
                        </Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>

              <View className="p-4 gap-3">
                <TextInput
                  value={previewCaption}
                  onChangeText={setPreviewCaption}
                  placeholder="Add a caption..."
                  placeholderTextColor={COLORS.textMuted}
                  className="rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-ink text-sm"
                />

                {previewMoment.syncError && (
                  <Text className="text-xs" style={{ color: COLORS.warning }}>
                    {previewMoment.syncError}
                  </Text>
                )}

                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => void handleSavePreviewCaption()}
                      className="px-3.5 py-2 rounded-xl"
                      style={{ backgroundColor: COLORS.accentSoft }}
                    >
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: COLORS.accent }}
                      >
                        Save Caption
                      </Text>
                    </Pressable>

                    {!previewMoment.driveFileId && driveConnected && (
                      <Pressable
                        onPress={() => void syncMoment(previewMoment)}
                        className="flex-row items-center gap-1 px-3 py-2 rounded-xl bg-obsidian border border-hairline"
                      >
                        <CloudUpload size={13} color={COLORS.opportunity} />
                        <Text
                          className="text-xs font-medium"
                          style={{ color: COLORS.opportunity }}
                        >
                          Upload
                        </Text>
                      </Pressable>
                    )}

                    {previewMoment.driveWebViewLink && (
                      <Pressable
                        onPress={() =>
                          void WebBrowser.openBrowserAsync(
                            previewMoment.driveWebViewLink as string
                          )
                        }
                        className="p-2 rounded-xl bg-obsidian border border-hairline"
                        accessibilityLabel="Open in Google Drive"
                      >
                        <ExternalLink size={14} color={COLORS.textSecondary} />
                      </Pressable>
                    )}
                  </View>

                  <Pressable
                    onPress={() => void handleDelete(previewMoment)}
                    className="p-2 rounded-xl bg-obsidian border border-hairline"
                    accessibilityLabel="Delete photo"
                  >
                    <Trash2 size={14} color={COLORS.risk} />
                  </Pressable>
                </View>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}
