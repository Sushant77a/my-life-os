import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  Polygon,
  RadialGradient,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { formatSignedDelta } from '@/lib/analytics';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';
import type { LifeArea } from '@/types/lifeOs';

interface LifeBalanceRadarProps {
  areas: LifeArea[];
  size?: number;
}

const GRID_LEVELS = [25, 50, 75, 100];
const VB_WIDTH = 344;
const VB_HEIGHT = 276;
const CX = VB_WIDTH / 2;
const CY = VB_HEIGHT / 2;
const MAX_RADIUS = 84;
const LABEL_RADIUS = MAX_RADIUS + 15;

export function LifeBalanceRadar({
  areas,
  size = 310,
}: LifeBalanceRadarProps) {
  const ordered = useMemo(
    () => [...areas].sort((a, b) => a.order - b.order).slice(0, 6),
    [areas]
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const count = Math.max(ordered.length, 3);
  const renderedWidth = Math.max(260, Math.min(size, 344));
  const renderedHeight = Math.round((renderedWidth * VB_HEIGHT) / VB_WIDTH);

  const pointFor = (index: number, percent: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    const r = (Math.max(0, Math.min(100, percent)) / 100) * MAX_RADIUS;
    return {
      x: CX + r * Math.cos(angle),
      y: CY + r * Math.sin(angle),
    };
  };

  const labelPointFor = (index: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / count;
    return {
      x: CX + LABEL_RADIUS * Math.cos(angle),
      y: CY + LABEL_RADIUS * Math.sin(angle),
      cos: Math.cos(angle),
      sin: Math.sin(angle),
    };
  };

  const toPointsString = (values: number[]) =>
    values
      .map((val, idx) => {
        const pt = pointFor(idx, val);
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(' ');

  const currentPolygon = toPointsString(ordered.map((a) => a.currentScore));
  const previousPolygon = toPointsString(
    ordered.map((a) => a.previousMonthScore)
  );

  const selectedArea = ordered.find((a) => a.id === selectedId) ?? null;

  return (
    <View className="items-center w-full">
      <Svg
        width={renderedWidth}
        height={renderedHeight}
        viewBox={`0 0 ${VB_WIDTH} ${VB_HEIGHT}`}
      >
        <Defs>
          <RadialGradient id="amberRadarFill" cx="50%" cy="50%" r="55%">
            <Stop offset="0%" stopColor={COLORS.accent} stopOpacity="0.34" />
            <Stop offset="100%" stopColor={COLORS.accent} stopOpacity="0.10" />
          </RadialGradient>
        </Defs>

        {/* Concentric hexagonal grid rings */}
        {GRID_LEVELS.map((level) => {
          const ringPoints = ordered
            .map((_, idx) => {
              const pt = pointFor(idx, level);
              return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <Polygon
              key={level}
              points={ringPoints}
              fill="none"
              stroke={level === 100 ? COLORS.border : COLORS.borderSubtle}
              strokeWidth={level === 100 ? 1.2 : 1}
            />
          );
        })}

        {/* Radial axis spokes */}
        {ordered.map((area, idx) => {
          const outer = pointFor(idx, 100);
          return (
            <Line
              key={`spoke-${area.id}`}
              x1={CX}
              y1={CY}
              x2={outer.x}
              y2={outer.y}
              stroke={
                selectedId === area.id ? COLORS.accentBorder : COLORS.borderSubtle
              }
              strokeWidth={selectedId === area.id ? 1.4 : 1}
            />
          );
        })}

        {/* Previous month comparison polygon (dashed muted outline) */}
        <Polygon
          points={previousPolygon}
          fill="rgba(156, 163, 175, 0.05)"
          stroke={COLORS.previousPolygon}
          strokeWidth={1.5}
          strokeDasharray="4 4"
        />

        {/* Current month polygon (warm amber) */}
        <Polygon
          points={currentPolygon}
          fill="url(#amberRadarFill)"
          stroke={COLORS.accent}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Interactive vertices & labels */}
        {ordered.map((area, idx) => {
          const pt = pointFor(idx, area.currentScore);
          const lbl = labelPointFor(idx);
          const isSelected = selectedId === area.id;

          const textAnchor =
            Math.abs(lbl.cos) < 0.25
              ? 'middle'
              : lbl.cos > 0
                ? 'start'
                : 'end';

          const dy = lbl.sin < -0.5 ? -4 : lbl.sin > 0.5 ? 11 : 4;

          return (
            <G
              key={area.id}
              onPress={() =>
                setSelectedId((prev) => (prev === area.id ? null : area.id))
              }
            >
              {/* Expanded touch target around vertex */}
              <Circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />
              {isSelected && (
                <Circle
                  cx={pt.x}
                  cy={pt.y}
                  r={8}
                  fill={COLORS.accentSoft}
                  stroke={COLORS.accent}
                  strokeWidth={1}
                />
              )}
              <Circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? 4.5 : 3.5}
                fill={COLORS.accent}
                stroke={COLORS.card}
                strokeWidth={1.5}
              />

              <SvgText
                x={lbl.x}
                y={lbl.y + dy}
                fill={isSelected ? COLORS.textPrimary : COLORS.textSecondary}
                fontSize={11}
                fontWeight={isSelected ? '600' : '500'}
                textAnchor={textAnchor}
              >
                {area.name}
              </SvgText>
            </G>
          );
        })}
      </Svg>

      {/* Selected axis inspection bar or quiet legend */}
      {selectedArea ? (
        <Pressable
          onPress={() => setSelectedId(null)}
          className="flex-row items-center justify-between w-full px-3.5 py-2.5 mt-1 rounded-xl bg-obsidian border border-hairline"
        >
          <View className="flex-row items-center gap-2">
            <View
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: selectedArea.color }}
            />
            <Text className="text-ink text-xs font-semibold">
              {selectedArea.name}
            </Text>
          </View>
          <View className="flex-row items-center gap-3">
            <Text className="text-muted text-xs" style={TABULAR_NUMS}>
              Last mo {selectedArea.previousMonthScore}%
            </Text>
            <Text className="text-ink text-xs font-semibold" style={TABULAR_NUMS}>
              Now {selectedArea.currentScore}%
            </Text>
            <Text
              className="text-xs font-semibold"
              style={[
                TABULAR_NUMS,
                {
                  color:
                    selectedArea.currentScore - selectedArea.previousMonthScore >=
                    0
                      ? COLORS.positive
                      : COLORS.warning,
                },
              ]}
            >
              {formatSignedDelta(
                selectedArea.currentScore - selectedArea.previousMonthScore,
                '%'
              )}
            </Text>
          </View>
        </Pressable>
      ) : (
        <View className="flex-row items-center justify-center gap-5 mt-1">
          <View className="flex-row items-center gap-1.5">
            <View
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: COLORS.accent }}
            />
            <Text className="text-muted text-[11px]">This month</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View
              className="w-4 border-t border-dashed"
              style={{ borderColor: COLORS.previousPolygon }}
            />
            <Text className="text-muted text-[11px]">Last month</Text>
          </View>
          <Text className="text-subtle text-[11px]">· Tap any axis</Text>
        </View>
      )}
    </View>
  );
}
