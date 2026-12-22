import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { RefreshCw, Smartphone } from 'lucide-react-native';
import {
  formatDuration,
  loadScreenTime,
  openUsageAccessSettings,
  type ScreenTimeData,
} from '@/lib/screenTime';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

export interface ScreenTimeCardProps {
  onLoaded?: (data: ScreenTimeData) => void;
}

export function ScreenTimeCard({ onLoaded }: ScreenTimeCardProps) {
  const [data, setData] = useState<ScreenTimeData | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const next = await loadScreenTime(7);
      setData(next);
      onLoaded?.(next);
    } finally {
      setRefreshing(false);
    }
  }, [onLoaded]);

  useEffect(() => {
    void refresh();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refresh();
      }
    });
    return () => sub.remove();
  }, [refresh]);

  if (!data) return null;

  const diffMinutes = data.totalMinutesToday - data.yesterdayMinutes;
  const maxDayMinutes = Math.max(
    60,
    ...data.daily.map((d) => d.minutes)
  );
  const avgMinutes =
    data.daily.length > 0
      ? Math.round(
          data.daily.reduce((sum, d) => sum + d.minutes, 0) / data.daily.length
        )
      : 0;

  return (
    <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5">
      {/* Header Row */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          <View
            className="w-7 h-7 rounded-lg items-center justify-center"
            style={{ backgroundColor: COLORS.accentSoft }}
          >
            <Smartphone size={14} color={COLORS.accent} strokeWidth={2} />
          </View>
          <View>
            <Text className="text-ink text-sm font-semibold">Screen Time</Text>
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          {data.status === 'preview' && (
            <View className="px-2 py-0.5 rounded-full bg-obsidian border border-hairline">
              <Text className="text-subtle text-[10px] font-medium">
                Preview
              </Text>
            </View>
          )}
          <Pressable
            onPress={() => void refresh()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Refresh screen time"
            className="p-1 active:opacity-60"
          >
            <RefreshCw
              size={14}
              color={refreshing ? COLORS.accent : COLORS.textMuted}
            />
          </Pressable>
        </View>
      </View>

      {data.status === 'needs_permission' ? (
        <View className="gap-3 pt-1">
          <Text className="text-muted text-xs leading-5">
            Grant Usage data access in Android Settings to show your real
            Samsung screen time here.
          </Text>
          <Pressable
            onPress={openUsageAccessSettings}
            accessibilityRole="button"
            className="w-full py-2.5 rounded-xl items-center justify-center active:opacity-85"
            style={{ backgroundColor: COLORS.accentSoft }}
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: COLORS.accent }}
            >
              Enable Usage Access
            </Text>
          </Pressable>
        </View>
      ) : (
        <>
          {/* Today Total + Yesterday Delta */}
          <View className="flex-row items-baseline justify-between gap-2">
            <View className="flex-row items-baseline gap-2">
              <Text
                className="text-ink text-3xl font-semibold tracking-tight"
                style={TABULAR_NUMS}
              >
                {formatDuration(data.totalMinutesToday)}
              </Text>
              <Text className="text-muted text-xs">today</Text>
            </View>

            <View className="items-end">
              <Text
                className="text-xs font-semibold"
                style={[
                  TABULAR_NUMS,
                  {
                    color:
                      diffMinutes <= 0 ? COLORS.positive : COLORS.warning,
                  },
                ]}
              >
                {diffMinutes === 0
                  ? 'Same as yesterday'
                  : diffMinutes < 0
                    ? `${formatDuration(Math.abs(diffMinutes))} less`
                    : `${formatDuration(diffMinutes)} more`}
              </Text>
              <Text className="text-subtle text-[10px]" style={TABULAR_NUMS}>
                7-day avg {formatDuration(avgMinutes)}
              </Text>
            </View>
          </View>

          {/* Minimal 7-Day Bar Chart */}
          <View className="flex-row items-end justify-between gap-2 h-14 pt-1">
            {data.daily.map((day, idx) => {
              const isToday = idx === data.daily.length - 1;
              const pct = Math.max(
                10,
                Math.round((day.minutes / maxDayMinutes) * 100)
              );
              return (
                <View key={day.date} className="flex-1 items-center gap-1.5">
                  <View className="w-full h-9 justify-end items-center">
                    <View
                      className="w-full rounded-md"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: isToday
                          ? COLORS.accent
                          : COLORS.border,
                      }}
                    />
                  </View>
                  <Text
                    className="text-[10px] font-medium"
                    style={{
                      color: isToday ? COLORS.accent : COLORS.textMuted,
                    }}
                  >
                    {day.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
}
