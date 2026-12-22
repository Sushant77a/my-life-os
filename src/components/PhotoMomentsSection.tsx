import React, { useMemo } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowUpRight, Camera, Cloud, HardDrive } from 'lucide-react-native';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

interface PhotoMomentsSectionProps {
  /** If provided, shows only moments for that YYYY-MM; otherwise shows latest moments overall. */
  monthKey?: string;
  title?: string;
}

export function PhotoMomentsSection({
  monthKey,
  title = 'Photo Moments',
}: PhotoMomentsSectionProps) {
  const router = useRouter();
  const { dataset } = useLifeOs();

  const items = useMemo(() => {
    const filtered = monthKey
      ? dataset.photoMoments.filter((m) => m.monthKey === monthKey)
      : dataset.photoMoments;
    return filtered.slice(0, 8);
  }, [dataset.photoMoments, monthKey]);

  const syncedCount = useMemo(
    () => items.filter((m) => m.syncStatus === 'synced').length,
    [items]
  );

  const openMoments = () => {
    router.push(
      monthKey
        ? { pathname: '/moments', params: { monthKey } }
        : { pathname: '/moments' }
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <Text className="text-ink text-base font-semibold tracking-tight">
            {title}
          </Text>
          {items.length > 0 && (
            <View className="px-2 py-0.5 rounded-full bg-surface border border-hairline">
              <Text className="text-muted text-[11px] font-medium" style={TABULAR_NUMS}>
                {items.length}
              </Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={openMoments}
          className="flex-row items-center gap-1 active:opacity-75"
        >
          <Text className="text-xs font-medium" style={{ color: COLORS.accent }}>
            {items.length > 0 ? 'Open gallery' : 'Add photo'}
          </Text>
          <ArrowUpRight size={13} color={COLORS.accent} />
        </Pressable>
      </View>

      {items.length === 0 ? (
        <Pressable
          onPress={openMoments}
          className="rounded-2xl bg-surface border border-hairline p-4 flex-row items-center gap-3.5 active:opacity-80"
        >
          <View
            className="w-11 h-11 rounded-xl items-center justify-center border"
            style={{
              backgroundColor: COLORS.accentSoft,
              borderColor: COLORS.accentBorder,
            }}
          >
            <Camera size={19} color={COLORS.accent} strokeWidth={1.9} />
          </View>
          <View className="flex-1">
            <Text className="text-ink text-sm font-medium">
              Save moments whenever you feel
            </Text>
            <Text className="text-muted text-xs mt-0.5 leading-4">
              Compressed locally for instant offline access, backed up to your
              private Google Drive.
            </Text>
          </View>
        </Pressable>
      ) : (
        <View className="rounded-2xl bg-surface border border-hairline p-3.5 gap-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2.5"
          >
            {items.map((moment) => (
              <Pressable
                key={moment.id}
                onPress={openMoments}
                className="w-24 h-24 rounded-xl overflow-hidden bg-obsidian border border-hairline active:opacity-80"
              >
                {moment.localUri ? (
                  <Image
                    source={{ uri: moment.localUri }}
                    className="w-full h-full"
                    resizeMode="cover"
                  />
                ) : (
                  <View className="flex-1 items-center justify-center gap-1 p-2">
                    <Cloud size={18} color={COLORS.opportunity} />
                    <Text className="text-subtle text-[10px] text-center">
                      In Drive
                    </Text>
                  </View>
                )}

                <View
                  className="absolute bottom-1.5 right-1.5 w-5 h-5 rounded-full items-center justify-center"
                  style={{ backgroundColor: 'rgba(15, 17, 21, 0.78)' }}
                >
                  {moment.syncStatus === 'synced' ? (
                    <Cloud size={11} color={COLORS.positive} />
                  ) : (
                    <HardDrive size={11} color={COLORS.accent} />
                  )}
                </View>
              </Pressable>
            ))}

            <Pressable
              onPress={openMoments}
              className="w-24 h-24 rounded-xl bg-obsidian border border-hairline border-dashed items-center justify-center gap-1 active:opacity-75"
            >
              <Camera size={18} color={COLORS.accent} />
              <Text
                className="text-[11px] font-medium"
                style={{ color: COLORS.accent }}
              >
                Add
              </Text>
            </Pressable>
          </ScrollView>

          <View className="flex-row items-center justify-between px-0.5">
            <Text className="text-muted text-[11px]">
              {syncedCount} of {items.length} synced to Google Drive
            </Text>
            <Text className="text-subtle text-[11px]">
              {monthKey ? 'This month' : 'Latest'}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
