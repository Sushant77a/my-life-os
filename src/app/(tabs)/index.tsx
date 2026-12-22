import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { LifeBalanceRadar } from '@/components/LifeBalanceRadar';
import { PhotoMomentsSection } from '@/components/PhotoMomentsSection';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenHeader } from '@/components/ScreenHeader';
import { ScreenTimeCard } from '@/components/ScreenTimeCard';
import {
  computeOverallOutOfTen,
  formatSignedDecimal,
  formatSignedDelta,
  roundOneDecimal,
} from '@/lib/analytics';
import { syncHomeWidget } from '@/lib/homeWidget';
import { formatDuration, type ScreenTimeData } from '@/lib/screenTime';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

export default function OverviewScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const {
    dataset,
    currentQuarterId,
    toggleGoalCompleted,
    syncMode,
  } = useLifeOs();

  const sortedAreas = useMemo(
    () => [...dataset.lifeAreas].sort((a, b) => a.order - b.order),
    [dataset.lifeAreas]
  );

  const overallCurrent = useMemo(
    () => computeOverallOutOfTen(sortedAreas.map((a) => a.currentScore)),
    [sortedAreas]
  );

  const overallPrevious = useMemo(
    () => computeOverallOutOfTen(sortedAreas.map((a) => a.previousMonthScore)),
    [sortedAreas]
  );

  const overallDelta = roundOneDecimal(overallCurrent - overallPrevious);

  const [screenTimeText, setScreenTimeText] = useState('—');

  const handleScreenTimeLoaded = useCallback((st: ScreenTimeData) => {
    setScreenTimeText(
      st.status === 'needs_permission'
        ? '—'
        : formatDuration(st.totalMinutesToday)
    );
  }, []);

  useEffect(() => {
    syncHomeWidget({
      overallScore: overallCurrent,
      overallDelta,
      screenTimeText,
    });
  }, [overallCurrent, overallDelta, screenTimeText]);

  const quarterFocusGoals = useMemo(() => {
    const active = dataset.goals.filter(
      (g) => g.quarter === currentQuarterId && !g.completed
    );
    const completed = dataset.goals.filter(
      (g) => g.quarter === currentQuarterId && g.completed
    );
    return [...active, ...completed].slice(0, 3);
  }, [dataset.goals, currentQuarterId]);

  const latestCheckin = dataset.weeklyCheckins[0] ?? null;

  const areaLookup = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    sortedAreas.forEach((a) => {
      map[a.id] = { name: a.name, color: a.color };
    });
    return map;
  }, [sortedAreas]);

  const radarSize = Math.max(260, Math.min(width - 68, 344));

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top']}>
      <ScreenHeader
        title="My Life OS"
        subtitle={
          syncMode === 'firebase' ? 'Synced privately' : 'Offline vault'
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-5 pb-10 gap-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Life Balance Hero Card */}
        <View className="rounded-2xl bg-surface border border-hairline p-5">
          <View className="flex-row items-start justify-between gap-3 mb-2">
            <View>
              <Text className="text-muted text-xs font-medium uppercase tracking-widest">
                Life Balance
              </Text>
              <View className="flex-row items-baseline gap-1.5 mt-1">
                <Text
                  className="text-ink text-4xl font-semibold tracking-tight"
                  style={TABULAR_NUMS}
                >
                  {overallCurrent.toFixed(1)}
                </Text>
                <Text
                  className="text-muted text-base font-medium"
                  style={TABULAR_NUMS}
                >
                  / 10
                </Text>
              </View>
            </View>

            <View
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-full border"
              style={{
                backgroundColor:
                  overallDelta >= 0 ? COLORS.positiveSoft : COLORS.warningSoft,
                borderColor:
                  overallDelta >= 0
                    ? COLORS.positiveBorder
                    : COLORS.warningBorder,
              }}
            >
              {overallDelta >= 0 ? (
                <TrendingUp size={13} color={COLORS.positive} strokeWidth={2.2} />
              ) : (
                <TrendingDown
                  size={13}
                  color={COLORS.warning}
                  strokeWidth={2.2}
                />
              )}
              <Text
                className="text-xs font-semibold"
                style={[
                  TABULAR_NUMS,
                  {
                    color:
                      overallDelta >= 0 ? COLORS.positive : COLORS.warning,
                  },
                ]}
              >
                {formatSignedDecimal(overallDelta)} vs last month
              </Text>
            </View>
          </View>

          <LifeBalanceRadar areas={sortedAreas} size={radarSize} />
        </View>

        {/* Samsung / Android Screen Time */}
        <ScreenTimeCard onLoaded={handleScreenTimeLoaded} />

        {/* Life Areas 2-Column Grid */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-ink text-base font-semibold tracking-tight">
              Life Areas
            </Text>
            <Text className="text-muted text-xs">Month-over-month</Text>
          </View>

          <View className="flex-row flex-wrap -mx-1.5">
            {sortedAreas.map((area) => {
              const delta = area.currentScore - area.previousMonthScore;
              const isPositive = delta >= 0;
              return (
                <View key={area.id} className="w-1/2 px-1.5 mb-3">
                  <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3">
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-row items-center gap-2 flex-1 min-w-0">
                        <View
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: area.color }}
                        />
                        <Text
                          className="text-ink text-[13px] font-medium"
                          numberOfLines={1}
                        >
                          {area.name}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-baseline justify-between">
                      <Text
                        className="text-ink text-2xl font-semibold tracking-tight"
                        style={TABULAR_NUMS}
                      >
                        {area.currentScore}%
                      </Text>
                      <Text
                        className="text-xs font-semibold"
                        style={[
                          TABULAR_NUMS,
                          {
                            color: isPositive
                              ? COLORS.positive
                              : COLORS.warning,
                          },
                        ]}
                      >
                        {formatSignedDelta(delta, '%')}
                      </Text>
                    </View>

                    <ProgressBar
                      value={area.currentScore}
                      previousValue={area.previousMonthScore}
                      color={area.color}
                      height={5}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* This Quarter's Focus */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-ink text-base font-semibold tracking-tight">
              This Quarter’s Focus
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/goals')}
              className="flex-row items-center gap-1 active:opacity-75"
            >
              <Text className="text-xs font-medium" style={{ color: COLORS.accent }}>
                All goals
              </Text>
              <ArrowUpRight size={13} color={COLORS.accent} />
            </Pressable>
          </View>

          <View className="rounded-2xl bg-surface border border-hairline overflow-hidden">
            {quarterFocusGoals.length === 0 ? (
              <View className="p-5 items-center">
                <Text className="text-muted text-sm text-center">
                  No quarterly goals yet. Add 3–5 clear outcomes in the Goals tab.
                </Text>
              </View>
            ) : (
              quarterFocusGoals.map((goal, idx) => {
                const area = areaLookup[goal.areaId];
                return (
                  <View
                    key={goal.id}
                    className={`p-4 gap-2.5 ${
                      idx > 0 ? 'border-t border-hairline' : ''
                    }`}
                  >
                    <View className="flex-row items-start gap-3">
                      <Pressable
                        onPress={() => void toggleGoalCompleted(goal.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: goal.completed }}
                        className="w-5 h-5 mt-0.5 rounded-md items-center justify-center border"
                        style={{
                          backgroundColor: goal.completed
                            ? COLORS.positive
                            : 'transparent',
                          borderColor: goal.completed
                            ? COLORS.positive
                            : COLORS.textMuted,
                        }}
                      >
                        {goal.completed && (
                          <Check size={13} color={COLORS.bg} strokeWidth={3} />
                        )}
                      </Pressable>

                      <View className="flex-1 gap-1.5">
                        <Text
                          className={`text-sm font-medium leading-5 ${
                            goal.completed
                              ? 'text-muted line-through'
                              : 'text-ink'
                          }`}
                        >
                          {goal.title}
                        </Text>

                        <View className="flex-row items-center justify-between">
                          <View className="flex-row items-center gap-1.5">
                            <View
                              className="w-1.5 h-1.5 rounded-full"
                              style={{
                                backgroundColor: area?.color ?? COLORS.accent,
                              }}
                            />
                            <Text className="text-muted text-[11px]">
                              {area?.name ?? goal.areaId}
                            </Text>
                          </View>
                          <Text
                            className="text-muted text-[11px] font-semibold"
                            style={TABULAR_NUMS}
                          >
                            {goal.progress}%
                          </Text>
                        </View>

                        <ProgressBar
                          value={goal.progress}
                          color={
                            goal.completed
                              ? COLORS.positive
                              : (area?.color ?? COLORS.accent)
                          }
                          height={4}
                        />
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* Recent Check-in Notes */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-ink text-base font-semibold tracking-tight">
              Recent Check-in Notes
            </Text>
            {latestCheckin ? (
              <Text className="text-muted text-xs" style={TABULAR_NUMS}>
                {latestCheckin.date}
              </Text>
            ) : null}
          </View>

          {latestCheckin ? (
            <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5">
              <View className="flex-row items-start gap-3">
                <View
                  className="w-7 h-7 rounded-lg items-center justify-center mt-0.5"
                  style={{ backgroundColor: COLORS.positiveSoft }}
                >
                  <Sparkles size={14} color={COLORS.positive} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: COLORS.positive }}
                  >
                    Weekly Win
                  </Text>
                  <Text className="text-ink text-sm leading-5">
                    {latestCheckin.win || 'No win logged for this check-in.'}
                  </Text>
                </View>
              </View>

              <View className="h-[1px] bg-hairline" />

              <View className="flex-row items-start gap-3">
                <View
                  className="w-7 h-7 rounded-lg items-center justify-center mt-0.5"
                  style={{ backgroundColor: COLORS.warningSoft }}
                >
                  <AlertCircle size={14} color={COLORS.warning} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: COLORS.warning }}
                  >
                    Friction / Blocker
                  </Text>
                  <Text className="text-muted text-sm leading-5">
                    {latestCheckin.blocker || 'No friction noted this week.'}
                  </Text>
                </View>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => router.push('/checkin')}
              className="rounded-2xl bg-surface border border-hairline p-5 items-center gap-2"
            >
              <Text className="text-ink text-sm font-medium">
                Log your first 60-second check-in
              </Text>
              <Text className="text-muted text-xs text-center">
                Capture this week’s pulse, win, and friction to illuminate trends.
              </Text>
            </Pressable>
          )}
        </View>

        {/* Photo Moments */}
        <PhotoMomentsSection title="Photo Moments" />
      </ScrollView>
    </SafeAreaView>
  );
}
