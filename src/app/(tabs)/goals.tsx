import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Check,
  CheckCircle2,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react-native';
import { ScoreSlider } from '@/components/ScoreSlider';
import { ScreenHeader } from '@/components/ScreenHeader';
import { formatQuarterLabel } from '@/lib/analytics';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

const RECOMMENDED_MAX_ACTIVE = 5;

export default function GoalsScreen() {
  const {
    dataset,
    currentQuarterId,
    addGoal,
    toggleGoalCompleted,
    updateGoalProgress,
    deleteGoal,
  } = useLifeOs();

  const [title, setTitle] = useState('');
  const [selectedAreaId, setSelectedAreaId] = useState(
    dataset.lifeAreas[0]?.id ?? 'career'
  );
  const [showArchive, setShowArchive] = useState(false);

  const areaLookup = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    dataset.lifeAreas.forEach((a) => {
      map[a.id] = { name: a.name, color: a.color };
    });
    return map;
  }, [dataset.lifeAreas]);

  const currentQuarterGoals = useMemo(
    () => dataset.goals.filter((g) => g.quarter === currentQuarterId),
    [dataset.goals, currentQuarterId]
  );

  const activeGoals = useMemo(
    () => currentQuarterGoals.filter((g) => !g.completed),
    [currentQuarterGoals]
  );

  const completedGoals = useMemo(
    () => currentQuarterGoals.filter((g) => g.completed),
    [currentQuarterGoals]
  );

  const archivedGoals = useMemo(
    () => dataset.goals.filter((g) => g.quarter !== currentQuarterId),
    [dataset.goals, currentQuarterId]
  );

  const handleAddGoal = async () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    await addGoal({
      title: trimmed,
      areaId: selectedAreaId,
      quarter: currentQuarterId,
    });
    setTitle('');
  };

  const focusHealthy =
    activeGoals.length >= 1 && activeGoals.length <= RECOMMENDED_MAX_ACTIVE;

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top']}>
      <ScreenHeader
        title="Quarterly Goals"
        subtitle="Keep focus tight (3–5 active)"
        showQuarterPill={false}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10 gap-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Focus Meter Pill */}
        <View className="rounded-2xl bg-surface border border-hairline px-4 py-3.5 flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-ink text-sm font-semibold">
              {formatQuarterLabel(currentQuarterId)} Focus Capacity
            </Text>
            <Text className="text-muted text-xs mt-0.5">
              {activeGoals.length > RECOMMENDED_MAX_ACTIVE
                ? 'Consider deferring one goal to stay focused on 3–5 essentials.'
                : 'Optimal focus range — protect depth over volume.'}
            </Text>
          </View>

          <View
            className="px-3 py-1.5 rounded-full border"
            style={{
              backgroundColor: focusHealthy
                ? COLORS.positiveSoft
                : COLORS.warningSoft,
              borderColor: focusHealthy
                ? COLORS.positiveBorder
                : COLORS.warningBorder,
            }}
          >
            <Text
              className="text-xs font-semibold"
              style={[
                TABULAR_NUMS,
                {
                  color: focusHealthy ? COLORS.positive : COLORS.warning,
                },
              ]}
            >
              {activeGoals.length} / {RECOMMENDED_MAX_ACTIVE} active
            </Text>
          </View>
        </View>

        {/* Quick-Add Goal Form */}
        <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5">
          <Text className="text-muted text-xs font-semibold uppercase tracking-widest">
            Quick Add Goal
          </Text>

          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="e.g., Ship Q1 platform architecture RFC"
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="done"
            onSubmitEditing={() => void handleAddGoal()}
            className="rounded-xl bg-obsidian border border-hairline px-3.5 py-3 text-ink text-sm"
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
          >
            {dataset.lifeAreas.map((area) => {
              const selected = selectedAreaId === area.id;
              return (
                <Pressable
                  key={area.id}
                  onPress={() => setSelectedAreaId(area.id)}
                  className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border"
                  style={{
                    backgroundColor: selected
                      ? COLORS.cardElevated
                      : COLORS.bg,
                    borderColor: selected ? area.color : COLORS.border,
                  }}
                >
                  <View
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: area.color }}
                  />
                  <Text
                    className="text-xs font-medium"
                    style={{
                      color: selected
                        ? COLORS.textPrimary
                        : COLORS.textSecondary,
                    }}
                  >
                    {area.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={() => void handleAddGoal()}
            disabled={!title.trim()}
            className="w-full py-3 rounded-xl flex-row items-center justify-center gap-1.5 active:opacity-85"
            style={{
              backgroundColor: title.trim()
                ? COLORS.accent
                : COLORS.cardElevated,
            }}
          >
            <Plus
              size={15}
              color={title.trim() ? COLORS.bg : COLORS.textMuted}
              strokeWidth={2.5}
            />
            <Text
              className="text-sm font-semibold"
              style={{
                color: title.trim() ? COLORS.bg : COLORS.textMuted,
              }}
            >
              Add to {formatQuarterLabel(currentQuarterId)}
            </Text>
          </Pressable>
        </View>

        {/* Active Quarterly Goals */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-ink text-base font-semibold tracking-tight">
              Active Goals ({activeGoals.length})
            </Text>
            <Text className="text-muted text-xs">Slide to update progress</Text>
          </View>

          {activeGoals.length === 0 ? (
            <View className="rounded-2xl bg-surface border border-hairline p-5 items-center">
              <Text className="text-muted text-sm text-center">
                All quarterly goals completed or none added yet. Add 3–5 clear
                targets above, or promote a move from SWOT.
              </Text>
            </View>
          ) : (
            activeGoals.map((goal) => {
              const area = areaLookup[goal.areaId];
              return (
                <View
                  key={goal.id}
                  className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5"
                >
                  <View className="flex-row items-start gap-3">
                    <Pressable
                      onPress={() => void toggleGoalCompleted(goal.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: goal.completed }}
                      className="w-6 h-6 mt-0.5 rounded-lg items-center justify-center border"
                      style={{
                        borderColor: COLORS.textMuted,
                        backgroundColor: 'transparent',
                      }}
                    />

                    <View className="flex-1 gap-2">
                      <Text className="text-ink text-sm font-medium leading-5">
                        {goal.title}
                      </Text>

                      <View className="flex-row items-center flex-wrap gap-2">
                        <View className="flex-row items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-obsidian border border-hairline">
                          <View
                            className="w-1.5 h-1.5 rounded-full"
                            style={{
                              backgroundColor: area?.color ?? COLORS.accent,
                            }}
                          />
                          <Text className="text-muted text-[11px] font-medium">
                            {area?.name ?? goal.areaId}
                          </Text>
                        </View>

                        {goal.linkedSwotActionId && (
                          <View
                            className="flex-row items-center gap-1 px-2 py-0.5 rounded-full"
                            style={{ backgroundColor: COLORS.opportunitySoft }}
                          >
                            <Link2 size={10} color={COLORS.opportunity} />
                            <Text
                              className="text-[10px] font-semibold"
                              style={{ color: COLORS.opportunity }}
                            >
                              From SWOT
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>

                    <Pressable
                      onPress={() => void deleteGoal(goal.id)}
                      hitSlop={8}
                      accessibilityLabel="Delete goal"
                      className="pt-0.5 active:opacity-60"
                    >
                      <Trash2 size={14} color={COLORS.textMuted} />
                    </Pressable>
                  </View>

                  <ScoreSlider
                    value={goal.progress}
                    onChange={(nextVal) =>
                      void updateGoalProgress(goal.id, nextVal)
                    }
                    accentColor={area?.color ?? COLORS.accent}
                    step={5}
                    compact
                  />
                </View>
              );
            })
          )}
        </View>

        {/* Completed This Quarter */}
        {completedGoals.length > 0 && (
          <View className="gap-3">
            <View className="flex-row items-center gap-2">
              <CheckCircle2 size={15} color={COLORS.positive} />
              <Text className="text-ink text-sm font-semibold">
                Completed in {formatQuarterLabel(currentQuarterId)} (
                {completedGoals.length})
              </Text>
            </View>

            <View className="rounded-2xl bg-surface border border-hairline overflow-hidden">
              {completedGoals.map((goal, idx) => {
                const area = areaLookup[goal.areaId];
                return (
                  <View
                    key={goal.id}
                    className={`p-4 flex-row items-center gap-3 ${
                      idx > 0 ? 'border-t border-hairline' : ''
                    }`}
                  >
                    <Pressable
                      onPress={() => void toggleGoalCompleted(goal.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: true }}
                      className="w-6 h-6 rounded-lg items-center justify-center"
                      style={{ backgroundColor: COLORS.positive }}
                    >
                      <Check size={14} color={COLORS.bg} strokeWidth={3} />
                    </Pressable>

                    <View className="flex-1 gap-1">
                      <Text className="text-muted text-sm line-through">
                        {goal.title}
                      </Text>
                      <Text className="text-subtle text-[11px]">
                        {area?.name ?? goal.areaId} · 100%
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => void deleteGoal(goal.id)}
                      hitSlop={8}
                      className="active:opacity-60"
                    >
                      <Trash2 size={14} color={COLORS.textMuted} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Past Quarters Archive */}
        {archivedGoals.length > 0 && (
          <View className="gap-2.5">
            <Pressable
              onPress={() => setShowArchive((prev) => !prev)}
              className="flex-row items-center justify-between py-1"
            >
              <Text className="text-muted text-xs font-semibold uppercase tracking-wider">
                Past Quarters Archive ({archivedGoals.length})
              </Text>
              <Text className="text-muted text-xs">
                {showArchive ? 'Hide' : 'Show'}
              </Text>
            </Pressable>

            {showArchive && (
              <View className="rounded-2xl bg-surface border border-hairline overflow-hidden">
                {archivedGoals.map((goal, idx) => (
                  <View
                    key={goal.id}
                    className={`px-4 py-3 flex-row items-center justify-between gap-2 ${
                      idx > 0 ? 'border-t border-hairline' : ''
                    }`}
                  >
                    <Text className="text-muted text-xs flex-1">
                      {goal.title}
                    </Text>
                    <Text className="text-subtle text-[11px]" style={TABULAR_NUMS}>
                      {formatQuarterLabel(goal.quarter)} · {goal.progress}%
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
