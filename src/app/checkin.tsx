import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Check, Clock, X } from 'lucide-react-native';
import { ScoreSlider } from '@/components/ScoreSlider';
import {
  computeOverallOutOfTen,
  formatSignedDelta,
  getTodayDateString,
} from '@/lib/analytics';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

export default function WeeklyCheckinModal() {
  const router = useRouter();
  const { dataset, submitWeeklyCheckin } = useLifeOs();

  const sortedAreas = useMemo(
    () => [...dataset.lifeAreas].sort((a, b) => a.order - b.order),
    [dataset.lifeAreas]
  );

  const [scores, setScores] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    sortedAreas.forEach((a) => {
      initial[a.id] = a.currentScore;
    });
    return initial;
  });
  const [win, setWin] = useState('');
  const [blocker, setBlocker] = useState('');
  const [saving, setSaving] = useState(false);

  const previewScore = useMemo(
    () => computeOverallOutOfTen(sortedAreas.map((a) => scores[a.id] ?? a.currentScore)),
    [scores, sortedAreas]
  );

  const dismissModal = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await submitWeeklyCheckin({ scores, win, blocker });
      dismissModal();
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Modal Header */}
        <View className="px-5 py-3.5 border-b border-hairline flex-row items-center justify-between">
          <View className="flex-row items-center gap-2.5">
            <View
              className="w-8 h-8 rounded-full items-center justify-center"
              style={{ backgroundColor: COLORS.accentSoft }}
            >
              <Clock size={15} color={COLORS.accent} />
            </View>
            <View>
              <Text className="text-ink text-base font-semibold">
                60-Second Check-in
              </Text>
              <Text className="text-muted text-xs" style={TABULAR_NUMS}>
                {getTodayDateString()} · Live pulse {previewScore.toFixed(1)} / 10
              </Text>
            </View>
          </View>

          <Pressable
            onPress={dismissModal}
            accessibilityRole="button"
            accessibilityLabel="Close check-in"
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
          {/* Sliders Card */}
          <View className="rounded-2xl bg-surface border border-hairline p-4 gap-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-muted text-xs font-semibold uppercase tracking-widest">
                Pulse Across 6 Life Areas
              </Text>
              <Text
                className="text-xs font-semibold"
                style={[TABULAR_NUMS, { color: COLORS.accent }]}
              >
                {previewScore.toFixed(1)} / 10
              </Text>
            </View>

            {sortedAreas.map((area, index) => {
              const value = scores[area.id] ?? area.currentScore;
              const delta = value - area.previousMonthScore;
              return (
                <View
                  key={area.id}
                  className={`gap-2 ${
                    index > 0 ? 'pt-3 border-t border-hairline' : ''
                  }`}
                >
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      <View
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: area.color }}
                      />
                      <Text className="text-ink text-sm font-medium">
                        {area.name}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Text
                        className="text-xs font-medium"
                        style={[
                          TABULAR_NUMS,
                          {
                            color:
                              delta >= 0 ? COLORS.positive : COLORS.warning,
                          },
                        ]}
                      >
                        {formatSignedDelta(delta, '%')}
                      </Text>
                      <Text
                        className="text-ink text-sm font-semibold w-10 text-right"
                        style={TABULAR_NUMS}
                      >
                        {value}%
                      </Text>
                    </View>
                  </View>

                  <ScoreSlider
                    value={value}
                    onChange={(nextVal) =>
                      setScores((prev) => ({ ...prev, [area.id]: nextVal }))
                    }
                    accentColor={area.color}
                    showStepButtons
                  />
                </View>
              );
            })}
          </View>

          {/* Reflection Inputs */}
          <View className="rounded-2xl bg-surface border border-hairline p-4 gap-4">
            <View className="gap-1.5">
              <Text
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: COLORS.positive }}
              >
                One win this week
              </Text>
              <TextInput
                value={win}
                onChangeText={setWin}
                placeholder="What moved the needle or felt quietly rewarding?"
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm min-h-[82px]"
              />
            </View>

            <View className="gap-1.5">
              <Text
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: COLORS.warning }}
              >
                One friction or blocker
              </Text>
              <TextInput
                value={blocker}
                onChangeText={setBlocker}
                placeholder="Where did energy leak or friction creep in?"
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm min-h-[82px]"
              />
            </View>
          </View>

          <Text className="text-muted text-xs text-center px-3 leading-5">
            Saving updates your Overview radar chart, Life Area deltas, and
            current Monthly Report Card immediately.
          </Text>
        </ScrollView>

        {/* Bottom Sticky CTA */}
        <View className="px-5 py-4 border-t border-hairline bg-obsidian">
          <Pressable
            onPress={() => void handleSave()}
            disabled={saving}
            className="w-full py-3.5 rounded-xl flex-row items-center justify-center gap-2 active:opacity-85"
            style={{
              backgroundColor: COLORS.accent,
              opacity: saving ? 0.65 : 1,
            }}
          >
            <Check size={17} color={COLORS.bg} strokeWidth={2.6} />
            <Text
              className="text-sm font-semibold"
              style={{ color: COLORS.bg }}
            >
              {saving ? 'Saving Check-in...' : 'Save Weekly Check-in'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
