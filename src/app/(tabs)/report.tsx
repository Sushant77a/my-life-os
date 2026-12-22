import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { PhotoMomentsSection } from '@/components/PhotoMomentsSection';
import { ProgressBar } from '@/components/ProgressBar';
import { ScreenHeader } from '@/components/ScreenHeader';
import {
  buildMomentumSummary,
  formatMonthLabel,
  formatSignedDecimal,
  formatSignedDelta,
  getHighlightsFromReport,
  roundOneDecimal,
} from '@/lib/analytics';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

export default function MonthlyReportScreen() {
  const {
    availableMonthKeys,
    currentMonthKey,
    getReportForMonth,
    updateMonthlyReflection,
  } = useLifeOs();

  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  const report = useMemo(
    () => getReportForMonth(selectedMonth),
    [getReportForMonth, selectedMonth]
  );

  const { biggestJump, needsAttention } = useMemo(
    () => getHighlightsFromReport(report),
    [report]
  );

  const [topWin, setTopWin] = useState(report.topWin);
  const [keyLesson, setKeyLesson] = useState(report.keyLesson);
  const [nextMonthFocus, setNextMonthFocus] = useState(report.nextMonthFocus);
  const [savedNotice, setSavedNotice] = useState(false);

  // Sync local editable fields whenever month switcher changes
  useEffect(() => {
    setTopWin(report.topWin);
    setKeyLesson(report.keyLesson);
    setNextMonthFocus(report.nextMonthFocus);
    setSavedNotice(false);
  }, [selectedMonth, report.topWin, report.keyLesson, report.nextMonthFocus]);

  const monthIndex = availableMonthKeys.indexOf(selectedMonth);
  const canGoPrev =
    monthIndex !== -1 && monthIndex < availableMonthKeys.length - 1;
  const canGoNext = monthIndex > 0;

  const scoreDelta = roundOneDecimal(
    report.overallScore - report.previousOverallScore
  );

  const momentumText = buildMomentumSummary(
    report.overallScore,
    scoreDelta,
    report.checkinCount
  );

  const hasUnsavedChanges =
    topWin !== report.topWin ||
    keyLesson !== report.keyLesson ||
    nextMonthFocus !== report.nextMonthFocus;

  const handleSaveReflection = async () => {
    await updateMonthlyReflection(selectedMonth, {
      topWin: topWin.trim(),
      keyLesson: keyLesson.trim(),
      nextMonthFocus: nextMonthFocus.trim(),
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top']}>
      <ScreenHeader
        title="Report Card"
        subtitle="Automatic monthly pulse"
        showQuarterPill={false}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10 gap-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Month Switcher */}
        <View className="flex-row items-center justify-between gap-2">
          <Pressable
            onPress={() =>
              canGoPrev && setSelectedMonth(availableMonthKeys[monthIndex + 1])
            }
            disabled={!canGoPrev}
            accessibilityLabel="Previous month"
            className="w-9 h-9 rounded-full bg-surface border border-hairline items-center justify-center"
            style={{ opacity: canGoPrev ? 1 : 0.35 }}
          >
            <ChevronLeft size={17} color={COLORS.textPrimary} />
          </Pressable>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 px-1"
          >
            {availableMonthKeys.map((key) => {
              const active = key === selectedMonth;
              return (
                <Pressable
                  key={key}
                  onPress={() => setSelectedMonth(key)}
                  className="px-4 py-2 rounded-full border"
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
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={() =>
              canGoNext && setSelectedMonth(availableMonthKeys[monthIndex - 1])
            }
            disabled={!canGoNext}
            accessibilityLabel="Next month"
            className="w-9 h-9 rounded-full bg-surface border border-hairline items-center justify-center"
            style={{ opacity: canGoNext ? 1 : 0.35 }}
          >
            <ChevronRight size={17} color={COLORS.textPrimary} />
          </Pressable>
        </View>

        {/* Summary Card */}
        <View className="rounded-2xl bg-surface border border-hairline p-5 gap-4">
          <View className="flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-3.5">
              <View
                className="w-16 h-16 rounded-2xl items-center justify-center border"
                style={{
                  backgroundColor: COLORS.accentSoft,
                  borderColor: COLORS.accentBorder,
                }}
              >
                <Text
                  className="text-3xl font-bold tracking-tight"
                  style={{ color: COLORS.accent }}
                >
                  {report.grade}
                </Text>
              </View>

              <View>
                <Text className="text-muted text-xs uppercase tracking-widest font-medium">
                  {report.label}
                </Text>
                <View className="flex-row items-baseline gap-1 mt-0.5">
                  <Text
                    className="text-ink text-3xl font-semibold tracking-tight"
                    style={TABULAR_NUMS}
                  >
                    {report.overallScore.toFixed(1)}
                  </Text>
                  <Text className="text-muted text-sm" style={TABULAR_NUMS}>
                    / 10
                  </Text>
                </View>
              </View>
            </View>

            <View
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-full border"
              style={{
                backgroundColor:
                  scoreDelta >= 0 ? COLORS.positiveSoft : COLORS.warningSoft,
                borderColor:
                  scoreDelta >= 0
                    ? COLORS.positiveBorder
                    : COLORS.warningBorder,
              }}
            >
              {scoreDelta >= 0 ? (
                <TrendingUp size={13} color={COLORS.positive} />
              ) : (
                <TrendingDown size={13} color={COLORS.warning} />
              )}
              <Text
                className="text-xs font-semibold"
                style={[
                  TABULAR_NUMS,
                  {
                    color: scoreDelta >= 0 ? COLORS.positive : COLORS.warning,
                  },
                ]}
              >
                {formatSignedDecimal(scoreDelta)} MoM
              </Text>
            </View>
          </View>

          <Text className="text-muted text-sm leading-5">{momentumText}</Text>

          <View className="flex-row gap-2.5 pt-1">
            <View className="flex-1 rounded-xl bg-obsidian border border-hairline px-3.5 py-3 flex-row items-center gap-2.5">
              <CalendarCheck size={16} color={COLORS.accent} />
              <View>
                <Text
                  className="text-ink text-sm font-semibold"
                  style={TABULAR_NUMS}
                >
                  {Math.min(report.checkinCount, 4)} / 4 weeks
                </Text>
                <Text className="text-muted text-[11px]">Check-in streak</Text>
              </View>
            </View>

            <View className="flex-1 rounded-xl bg-obsidian border border-hairline px-3.5 py-3 flex-row items-center gap-2.5">
              <Target size={16} color={COLORS.positive} />
              <View>
                <Text
                  className="text-ink text-sm font-semibold"
                  style={TABULAR_NUMS}
                >
                  {report.goalsCompleted} / {report.goalsTotal}
                </Text>
                <Text className="text-muted text-[11px]">Goals completed</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Highlights: Biggest Jump & Needs Attention */}
        <View className="flex-row gap-3">
          {biggestJump && (
            <View
              className="flex-1 rounded-2xl bg-surface border p-4 gap-2"
              style={{ borderColor: COLORS.positiveBorder }}
            >
              <View className="flex-row items-center gap-1.5">
                <Flame size={13} color={COLORS.positive} />
                <Text
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: COLORS.positive }}
                >
                  Biggest Jump
                </Text>
              </View>
              <Text className="text-ink text-base font-semibold">
                {biggestJump.name}
              </Text>
              <View className="flex-row items-baseline gap-2">
                <Text
                  className="text-ink text-xl font-semibold"
                  style={TABULAR_NUMS}
                >
                  {biggestJump.score}%
                </Text>
                <Text
                  className="text-xs font-semibold"
                  style={[TABULAR_NUMS, { color: COLORS.positive }]}
                >
                  {formatSignedDelta(biggestJump.delta, '%')}
                </Text>
              </View>
            </View>
          )}

          {needsAttention && (
            <View
              className="flex-1 rounded-2xl bg-surface border p-4 gap-2"
              style={{ borderColor: COLORS.warningBorder }}
            >
              <View className="flex-row items-center gap-1.5">
                <AlertTriangle size={13} color={COLORS.warning} />
                <Text
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: COLORS.warning }}
                >
                  Needs Attention
                </Text>
              </View>
              <Text className="text-ink text-base font-semibold">
                {needsAttention.name}
              </Text>
              <View className="flex-row items-baseline gap-2">
                <Text
                  className="text-ink text-xl font-semibold"
                  style={TABULAR_NUMS}
                >
                  {needsAttention.score}%
                </Text>
                <Text
                  className="text-xs font-semibold"
                  style={[TABULAR_NUMS, { color: COLORS.warning }]}
                >
                  {formatSignedDelta(needsAttention.delta, '%')}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* SWOT Movement Pills */}
        {report.swotShifts.length > 0 && (
          <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3">
            <View className="flex-row items-center gap-2">
              <Sparkles size={14} color={COLORS.opportunity} />
              <Text className="text-ink text-sm font-semibold">
                SWOT Movement
              </Text>
            </View>
            <View className="gap-2">
              {report.swotShifts.map((shift, idx) => (
                <View
                  key={idx}
                  className="px-3 py-2 rounded-xl bg-obsidian border border-hairline"
                >
                  <Text className="text-ink text-xs leading-5">{shift}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Area-by-Area Comparison */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-ink text-base font-semibold tracking-tight">
              Area-by-Area Comparison
            </Text>
            <Text className="text-muted text-[11px]">Tick = last month</Text>
          </View>

          <View className="gap-3.5">
            {report.areaSnapshots.map((snap) => (
              <View key={snap.areaId} className="gap-1.5">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2">
                    <View
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: snap.color }}
                    />
                    <Text className="text-ink text-sm font-medium">
                      {snap.name}
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-2.5">
                    <Text className="text-subtle text-xs" style={TABULAR_NUMS}>
                      {snap.previousScore}% →
                    </Text>
                    <Text
                      className="text-ink text-sm font-semibold w-9 text-right"
                      style={TABULAR_NUMS}
                    >
                      {snap.score}%
                    </Text>
                    <Text
                      className="text-xs font-semibold w-10 text-right"
                      style={[
                        TABULAR_NUMS,
                        {
                          color:
                            snap.delta >= 0 ? COLORS.positive : COLORS.warning,
                        },
                      ]}
                    >
                      {formatSignedDelta(snap.delta, '%')}
                    </Text>
                  </View>
                </View>

                <ProgressBar
                  value={snap.score}
                  previousValue={snap.previousScore}
                  color={snap.color}
                  height={7}
                />
              </View>
            ))}
          </View>
        </View>

        {/* Editable Monthly Reflection */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-ink text-base font-semibold tracking-tight">
              Monthly Reflection
            </Text>
            {savedNotice ? (
              <View
                className="flex-row items-center gap-1 px-2.5 py-1 rounded-full"
                style={{ backgroundColor: COLORS.positiveSoft }}
              >
                <Check size={12} color={COLORS.positive} strokeWidth={2.5} />
                <Text
                  className="text-[11px] font-semibold"
                  style={{ color: COLORS.positive }}
                >
                  Saved
                </Text>
              </View>
            ) : null}
          </View>

          <View className="gap-1.5">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: COLORS.positive }}
            >
              Top Win
            </Text>
            <TextInput
              value={topWin}
              onChangeText={setTopWin}
              placeholder="What are you proudest of this month?"
              placeholderTextColor={COLORS.textMuted}
              multiline
              textAlignVertical="top"
              className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm min-h-[72px]"
            />
          </View>

          <View className="gap-1.5">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: COLORS.opportunity }}
            >
              Key Lesson
            </Text>
            <TextInput
              value={keyLesson}
              onChangeText={setKeyLesson}
              placeholder="What pattern became clear only in hindsight?"
              placeholderTextColor={COLORS.textMuted}
              multiline
              textAlignVertical="top"
              className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm min-h-[72px]"
            />
          </View>

          <View className="gap-1.5">
            <Text
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: COLORS.accent }}
            >
              Next Month’s #1 Focus
            </Text>
            <TextInput
              value={nextMonthFocus}
              onChangeText={setNextMonthFocus}
              placeholder="If only one lever improves next month, what is it?"
              placeholderTextColor={COLORS.textMuted}
              multiline
              textAlignVertical="top"
              className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm min-h-[72px]"
            />
          </View>

          <Pressable
            onPress={() => void handleSaveReflection()}
            disabled={!hasUnsavedChanges}
            className="w-full py-3 rounded-xl items-center justify-center active:opacity-85"
            style={{
              backgroundColor: hasUnsavedChanges
                ? COLORS.accent
                : COLORS.cardElevated,
            }}
          >
            <Text
              className="text-sm font-semibold"
              style={{
                color: hasUnsavedChanges ? COLORS.bg : COLORS.textMuted,
              }}
            >
              {hasUnsavedChanges
                ? 'Save Reflection'
                : 'Reflection Up to Date'}
            </Text>
          </Pressable>
        </View>

        {/* Month-Scoped Photo Moments */}
        <PhotoMomentsSection
          monthKey={selectedMonth}
          title={`${report.label} Photos`}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
