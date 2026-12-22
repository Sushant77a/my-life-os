import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, Plus, Settings } from 'lucide-react-native';
import { formatQuarterLabel } from '@/lib/analytics';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS } from '@/theme/tokens';

interface ScreenHeaderProps {
  title?: string;
  subtitle?: string;
  showQuarterPill?: boolean;
  showPrivateBadge?: boolean;
  showCheckinButton?: boolean;
}

export function ScreenHeader({
  title = 'My Life OS',
  subtitle,
  showQuarterPill = true,
  showPrivateBadge = true,
  showCheckinButton = true,
}: ScreenHeaderProps) {
  const router = useRouter();
  const { lockVault, currentQuarterId } = useLifeOs();

  return (
    <View className="px-5 pt-3 pb-4 border-b border-hairline bg-obsidian">
      <View className="flex-row items-center justify-between gap-2">
        <View className="flex-1 min-w-0">
          <View className="flex-row items-center flex-wrap gap-2">
            <Text
              className="text-ink text-2xl font-semibold tracking-tight"
              numberOfLines={1}
            >
              {title}
            </Text>

            {showPrivateBadge && (
              <Pressable
                onPress={lockVault}
                accessibilityRole="button"
                accessibilityLabel="Lock private vault"
                className="flex-row items-center gap-1 px-2.5 py-1 rounded-full bg-surface border border-hairline active:opacity-75"
              >
                <Lock size={11} color={COLORS.textSecondary} strokeWidth={2} />
                <Text className="text-muted text-[11px] font-medium tracking-wide">
                  Private
                </Text>
              </Pressable>
            )}
          </View>

          <View className="flex-row items-center gap-2 mt-1.5">
            {showQuarterPill && (
              <View className="px-2 py-0.5 rounded-md bg-surface border border-hairline">
                <Text className="text-muted text-[11px] font-medium">
                  {formatQuarterLabel(currentQuarterId)}
                </Text>
              </View>
            )}
            {subtitle ? (
              <Text className="text-muted text-xs" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>

        <View className="flex-row items-center gap-2 shrink-0">
          <Pressable
            onPress={() => router.push('/settings')}
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            className="w-9 h-9 rounded-full bg-surface border border-hairline items-center justify-center active:opacity-75"
          >
            <Settings size={16} color={COLORS.textSecondary} strokeWidth={1.9} />
          </Pressable>

          {showCheckinButton && (
            <Pressable
              onPress={() => router.push('/checkin')}
              accessibilityRole="button"
              accessibilityLabel="Start 60-second weekly check-in"
              className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full active:opacity-85"
              style={{ backgroundColor: COLORS.accent }}
            >
              <Plus size={15} color={COLORS.bg} strokeWidth={2.5} />
              <Text
                className="text-[13px] font-semibold"
                style={{ color: COLORS.bg }}
              >
                Check-in
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}
