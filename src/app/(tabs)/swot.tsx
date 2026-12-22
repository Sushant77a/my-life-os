import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  GitCompareArrows,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { ScreenHeader } from '@/components/ScreenHeader';
import { useLifeOs } from '@/store/LifeOsContext';
import { COLORS, SWOT_THEME, TABULAR_NUMS } from '@/theme/tokens';
import type { SwotPairType, SwotQuadrantKey } from '@/types/lifeOs';

const QUADRANTS: SwotQuadrantKey[] = [
  'strengths',
  'weaknesses',
  'opportunities',
  'threats',
];

const PAIR_OPTIONS: {
  type: SwotPairType;
  label: string;
  hint: string;
  color: string;
}[] = [
  {
    type: 'SO',
    label: 'S + O',
    hint: 'Strength + Opportunity → Growth move',
    color: COLORS.positive,
  },
  {
    type: 'WO',
    label: 'W + O',
    hint: 'Weakness + Opportunity → Turnaround move',
    color: COLORS.opportunity,
  },
  {
    type: 'ST',
    label: 'S + T',
    hint: 'Strength + Threat → Protective move',
    color: COLORS.accent,
  },
  {
    type: 'WT',
    label: 'W + T',
    hint: 'Weakness + Threat → Defensive move',
    color: COLORS.warning,
  },
];

export default function SwotScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const {
    dataset,
    addSwotItem,
    deleteSwotItem,
    addSwotAction,
    deleteSwotAction,
    promoteSwotActionToGoal,
    createSwotQuarter,
  } = useLifeOs();

  const sortedSnapshots = useMemo(
    () => [...dataset.swotSnapshots].sort((a, b) => b.id.localeCompare(a.id)),
    [dataset.swotSnapshots]
  );

  const [selectedQuarterId, setSelectedQuarterId] = useState(
    sortedSnapshots[0]?.id ?? '2026-Q4'
  );
  const [compareMode, setCompareMode] = useState(false);

  // Per-quadrant inline add state
  const [draftByQuadrant, setDraftByQuadrant] = useState<
    Record<SwotQuadrantKey, string>
  >({
    strengths: '',
    weaknesses: '',
    opportunities: '',
    threats: '',
  });
  const [openAddQuadrant, setOpenAddQuadrant] =
    useState<SwotQuadrantKey | null>(null);

  // New action builder state
  const [pairType, setPairType] = useState<SwotPairType>('SO');
  const [actionText, setActionText] = useState('');
  const [actionAreaId, setActionAreaId] = useState(
    dataset.lifeAreas[0]?.id ?? 'career'
  );
  const [showActionForm, setShowActionForm] = useState(false);

  const activeSnapshot =
    sortedSnapshots.find((s) => s.id === selectedQuarterId) ??
    sortedSnapshots[0];

  const previousSnapshot = useMemo(() => {
    const idx = sortedSnapshots.findIndex((s) => s.id === activeSnapshot?.id);
    if (idx === -1 || idx + 1 >= sortedSnapshots.length) return null;
    return sortedSnapshots[idx + 1];
  }, [activeSnapshot?.id, sortedSnapshots]);

  const areaLookup = useMemo(() => {
    const map: Record<string, { name: string; color: string }> = {};
    dataset.lifeAreas.forEach((a) => {
      map[a.id] = { name: a.name, color: a.color };
    });
    return map;
  }, [dataset.lifeAreas]);

  const useTwoColGrid = width >= 360;

  const handleAddItem = async (quadrant: SwotQuadrantKey) => {
    if (!activeSnapshot) return;
    const text = draftByQuadrant[quadrant].trim();
    if (!text) return;
    await addSwotItem(activeSnapshot.id, quadrant, text);
    setDraftByQuadrant((prev) => ({ ...prev, [quadrant]: '' }));
    setOpenAddQuadrant(null);
  };

  const handleAddAction = async () => {
    if (!activeSnapshot) return;
    if (!actionText.trim()) return;
    await addSwotAction(activeSnapshot.id, {
      pairType,
      text: actionText.trim(),
      areaId: actionAreaId,
    });
    setActionText('');
    setShowActionForm(false);
  };

  const handleCreateNextQuarter = async () => {
    const nextId = '2027-Q1';
    await createSwotQuarter(nextId);
    setSelectedQuarterId(nextId);
  };

  if (!activeSnapshot) {
    return (
      <SafeAreaView className="flex-1 bg-obsidian" edges={['top']}>
        <ScreenHeader title="Personal SWOT" />
      </SafeAreaView>
    );
  }

  const activePairMeta =
    PAIR_OPTIONS.find((p) => p.type === pairType) ?? PAIR_OPTIONS[0];

  return (
    <SafeAreaView className="flex-1 bg-obsidian" edges={['top']}>
      <ScreenHeader
        title="Personal SWOT"
        subtitle="Quarterly self-audit"
        showQuarterPill={false}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10 gap-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Quarter Snapshot Selector */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between gap-2">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2 pr-2"
            >
              {sortedSnapshots.map((snap) => {
                const isSelected = snap.id === activeSnapshot.id;
                return (
                  <Pressable
                    key={snap.id}
                    onPress={() => setSelectedQuarterId(snap.id)}
                    className="px-3.5 py-2 rounded-full border"
                    style={{
                      backgroundColor: isSelected
                        ? COLORS.accentSoft
                        : COLORS.card,
                      borderColor: isSelected
                        ? COLORS.accent
                        : COLORS.border,
                    }}
                  >
                    <Text
                      className="text-xs font-semibold"
                      style={{
                        color: isSelected ? COLORS.accent : COLORS.textSecondary,
                      }}
                    >
                      {snap.quarterLabel}
                    </Text>
                  </Pressable>
                );
              })}

              {!sortedSnapshots.some((s) => s.id === '2027-Q1') && (
                <Pressable
                  onPress={() => void handleCreateNextQuarter()}
                  className="flex-row items-center gap-1 px-3 py-2 rounded-full bg-surface border border-hairline active:opacity-75"
                >
                  <Plus size={12} color={COLORS.textSecondary} />
                  <Text className="text-muted text-xs font-medium">Q1 2027</Text>
                </Pressable>
              )}
            </ScrollView>

            {previousSnapshot && (
              <Pressable
                onPress={() => setCompareMode((prev) => !prev)}
                className="flex-row items-center gap-1.5 px-3 py-2 rounded-full border shrink-0"
                style={{
                  backgroundColor: compareMode
                    ? COLORS.opportunitySoft
                    : COLORS.card,
                  borderColor: compareMode
                    ? COLORS.opportunityBorder
                    : COLORS.border,
                }}
              >
                <GitCompareArrows
                  size={13}
                  color={
                    compareMode ? COLORS.opportunity : COLORS.textSecondary
                  }
                />
                <Text
                  className="text-xs font-medium"
                  style={{
                    color: compareMode
                      ? COLORS.opportunity
                      : COLORS.textSecondary,
                  }}
                >
                  vs {previousSnapshot.quarterLabel}
                </Text>
              </Pressable>
            )}
          </View>

          {/* Archive Evolution Comparison Banner */}
          {compareMode && previousSnapshot && (
            <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3">
              <View className="flex-row items-center justify-between">
                <Text className="text-ink text-xs font-semibold uppercase tracking-wider">
                  Evolution: {previousSnapshot.quarterLabel} →{' '}
                  {activeSnapshot.quarterLabel}
                </Text>
                <Text className="text-muted text-[11px]" style={TABULAR_NUMS}>
                  S {previousSnapshot.strengths.length}→
                  {activeSnapshot.strengths.length} · W{' '}
                  {previousSnapshot.weaknesses.length}→
                  {activeSnapshot.weaknesses.length}
                </Text>
              </View>

              <View className="gap-2">
                <Text
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: COLORS.warning }}
                >
                  Previous Weaknesses ({previousSnapshot.quarterLabel})
                </Text>
                {previousSnapshot.weaknesses.map((item, idx) => (
                  <Text key={idx} className="text-muted text-xs leading-5">
                    • {item}
                  </Text>
                ))}
              </View>

              <View className="h-[1px] bg-hairline" />

              <View className="gap-2">
                <Text
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: COLORS.positive }}
                >
                  Current Strengths ({activeSnapshot.quarterLabel})
                </Text>
                {activeSnapshot.strengths.map((item, idx) => (
                  <Text key={idx} className="text-ink text-xs leading-5">
                    • {item}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* 2x2 Color-Coded SWOT Grid */}
        <View className={useTwoColGrid ? 'flex-row flex-wrap -mx-1.5' : 'gap-3'}>
          {QUADRANTS.map((quadrant) => {
            const theme = SWOT_THEME[quadrant];
            const items = activeSnapshot[quadrant];
            const isAdding = openAddQuadrant === quadrant;

            return (
              <View
                key={quadrant}
                className={useTwoColGrid ? 'w-1/2 px-1.5 mb-3' : 'w-full'}
              >
                <View
                  className="rounded-2xl bg-surface border p-3 gap-3 flex-1"
                  style={{ borderColor: COLORS.border }}
                >
                  {/* Quadrant Header */}
                  <View className="flex-row items-center justify-between gap-1">
                    <View className="flex-row items-center gap-1.5 flex-1 min-w-0">
                      <View
                        className="w-5 h-5 rounded-md items-center justify-center shrink-0"
                        style={{ backgroundColor: theme.softBg }}
                      >
                        <Text
                          className="text-[11px] font-bold"
                          style={{ color: theme.color }}
                        >
                          {theme.short}
                        </Text>
                      </View>
                      <Text
                        className="text-ink text-[12px] font-semibold"
                        numberOfLines={1}
                      >
                        {theme.label}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() =>
                        setOpenAddQuadrant(isAdding ? null : quadrant)
                      }
                      accessibilityLabel={`Add ${theme.label} item`}
                      className="w-6 h-6 rounded-md items-center justify-center active:opacity-75"
                      style={{ backgroundColor: theme.softBg }}
                    >
                      <Plus size={13} color={theme.color} strokeWidth={2.5} />
                    </Pressable>
                  </View>

                  {/* Inline Add Field */}
                  {isAdding && (
                    <View className="gap-2">
                      <TextInput
                        value={draftByQuadrant[quadrant]}
                        onChangeText={(txt) =>
                          setDraftByQuadrant((prev) => ({
                            ...prev,
                            [quadrant]: txt,
                          }))
                        }
                        placeholder={theme.placeholder}
                        placeholderTextColor={COLORS.textMuted}
                        onSubmitEditing={() => void handleAddItem(quadrant)}
                        returnKeyType="done"
                        autoFocus
                        className="rounded-lg bg-obsidian border border-hairline px-2.5 py-2 text-ink text-xs"
                      />
                      <View className="flex-row justify-end gap-2">
                        <Pressable
                          onPress={() => setOpenAddQuadrant(null)}
                          className="px-2.5 py-1 rounded-md"
                        >
                          <Text className="text-muted text-[11px]">Cancel</Text>
                        </Pressable>
                        <Pressable
                          onPress={() => void handleAddItem(quadrant)}
                          className="px-2.5 py-1 rounded-md"
                          style={{ backgroundColor: theme.softBg }}
                        >
                          <Text
                            className="text-[11px] font-semibold"
                            style={{ color: theme.color }}
                          >
                            Add
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  )}

                  {/* Items List */}
                  <View className="gap-2">
                    {items.length === 0 ? (
                      <Text className="text-subtle text-xs italic">
                        Tap + to capture a note.
                      </Text>
                    ) : (
                      items.map((entry, idx) => (
                        <View
                          key={`${quadrant}-${idx}`}
                          className="flex-row items-start justify-between gap-2 pt-1.5 border-t border-hairline"
                        >
                          <Text className="text-ink text-xs leading-[18px] flex-1">
                            {entry}
                          </Text>
                          <Pressable
                            onPress={() =>
                              void deleteSwotItem(
                                activeSnapshot.id,
                                quadrant,
                                idx
                              )
                            }
                            hitSlop={8}
                            accessibilityLabel={`Delete ${theme.label} item`}
                            className="pt-0.5 active:opacity-60"
                          >
                            <Trash2 size={12} color={COLORS.textMuted} />
                          </Pressable>
                        </View>
                      ))
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Turn Insights into Action */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Sparkles size={15} color={COLORS.accent} />
              <Text className="text-ink text-base font-semibold tracking-tight">
                Turn Insights into Action
              </Text>
            </View>
            <Pressable
              onPress={() => setShowActionForm((prev) => !prev)}
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-hairline active:opacity-75"
            >
              <Plus size={12} color={COLORS.accent} strokeWidth={2.5} />
              <Text
                className="text-xs font-semibold"
                style={{ color: COLORS.accent }}
              >
                Pair move
              </Text>
            </Pressable>
          </View>

          {showActionForm && (
            <View className="rounded-2xl bg-surface border border-hairline p-4 gap-3.5">
              <View className="flex-row flex-wrap gap-2">
                {PAIR_OPTIONS.map((opt) => {
                  const selected = pairType === opt.type;
                  return (
                    <Pressable
                      key={opt.type}
                      onPress={() => setPairType(opt.type)}
                      className="px-3 py-1.5 rounded-full border"
                      style={{
                        backgroundColor: selected
                          ? COLORS.accentSoft
                          : COLORS.bg,
                        borderColor: selected ? COLORS.accent : COLORS.border,
                      }}
                    >
                      <Text
                        className="text-xs font-semibold"
                        style={{
                          color: selected
                            ? COLORS.accent
                            : COLORS.textSecondary,
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text className="text-muted text-xs">{activePairMeta.hint}</Text>

              <TextInput
                value={actionText}
                onChangeText={setActionText}
                placeholder="Write one concrete move to act on this insight..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                className="rounded-xl bg-obsidian border border-hairline px-3.5 py-2.5 text-ink text-sm min-h-[64px]"
              />

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
              >
                {dataset.lifeAreas.map((area) => {
                  const active = actionAreaId === area.id;
                  return (
                    <Pressable
                      key={area.id}
                      onPress={() => setActionAreaId(area.id)}
                      className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border"
                      style={{
                        backgroundColor: active
                          ? COLORS.cardElevated
                          : COLORS.bg,
                        borderColor: active ? area.color : COLORS.border,
                      }}
                    >
                      <View
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: area.color }}
                      />
                      <Text className="text-ink text-xs">{area.name}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View className="flex-row justify-end gap-2">
                <Pressable
                  onPress={() => setShowActionForm(false)}
                  className="px-3.5 py-2 rounded-xl"
                >
                  <Text className="text-muted text-xs font-medium">Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleAddAction()}
                  className="px-4 py-2 rounded-xl"
                  style={{ backgroundColor: COLORS.accent }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: COLORS.bg }}
                  >
                    Save Move
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Action Cards */}
          <View className="gap-3">
            {activeSnapshot.actions.length === 0 ? (
              <View className="rounded-2xl bg-surface border border-hairline p-5 items-center">
                <Text className="text-muted text-xs text-center leading-5">
                  Pair a Strength + Opportunity or Weakness + Opportunity into a
                  concrete move, then send it straight to Goals in one tap.
                </Text>
              </View>
            ) : (
              activeSnapshot.actions.map((action) => {
                const pairMeta =
                  PAIR_OPTIONS.find((p) => p.type === action.pairType) ??
                  PAIR_OPTIONS[0];
                const area = areaLookup[action.areaId];
                const isPromoted = Boolean(action.promotedToGoalId);

                return (
                  <View
                    key={action.id}
                    className="rounded-2xl bg-surface border border-hairline p-4 gap-3"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-row items-center gap-2">
                        <View
                          className="px-2 py-0.5 rounded-md border"
                          style={{
                            backgroundColor: COLORS.bg,
                            borderColor: pairMeta.color,
                          }}
                        >
                          <Text
                            className="text-[11px] font-semibold"
                            style={{ color: pairMeta.color }}
                          >
                            {pairMeta.label}
                          </Text>
                        </View>
                        {area && (
                          <View className="flex-row items-center gap-1.5">
                            <View
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: area.color }}
                            />
                            <Text className="text-muted text-xs">
                              {area.name}
                            </Text>
                          </View>
                        )}
                      </View>

                      <Pressable
                        onPress={() =>
                          void deleteSwotAction(activeSnapshot.id, action.id)
                        }
                        hitSlop={8}
                        className="active:opacity-60"
                      >
                        <Trash2 size={13} color={COLORS.textMuted} />
                      </Pressable>
                    </View>

                    <Text className="text-ink text-sm leading-5">
                      {action.text}
                    </Text>

                    <View className="flex-row items-center justify-end">
                      {isPromoted ? (
                        <Pressable
                          onPress={() => router.push('/(tabs)/goals')}
                          className="flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border"
                          style={{
                            backgroundColor: COLORS.positiveSoft,
                            borderColor: COLORS.positiveBorder,
                          }}
                        >
                          <CheckCircle2 size={13} color={COLORS.positive} />
                          <Text
                            className="text-xs font-semibold"
                            style={{ color: COLORS.positive }}
                          >
                            Sent to Goals
                          </Text>
                        </Pressable>
                      ) : (
                        <Pressable
                          onPress={() =>
                            void promoteSwotActionToGoal(
                              activeSnapshot.id,
                              action.id
                            )
                          }
                          className="flex-row items-center gap-1.5 px-3.5 py-2 rounded-full active:opacity-85"
                          style={{ backgroundColor: COLORS.accentSoft }}
                        >
                          <Text
                            className="text-xs font-semibold"
                            style={{ color: COLORS.accent }}
                          >
                            Send to Goals
                          </Text>
                          <ArrowRight size={13} color={COLORS.accent} />
                        </Pressable>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
