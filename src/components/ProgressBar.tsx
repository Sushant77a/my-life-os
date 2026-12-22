import React from 'react';
import { View } from 'react-native';
import { COLORS } from '@/theme/tokens';

interface ProgressBarProps {
  value: number; // 0-100
  previousValue?: number; // optional subtle reference marker
  color?: string;
  height?: number;
}

export function ProgressBar({
  value,
  previousValue,
  color = COLORS.accent,
  height = 6,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value));
  const prevPct =
    typeof previousValue === 'number'
      ? Math.max(0, Math.min(100, previousValue))
      : null;

  return (
    <View
      className="w-full rounded-full overflow-hidden justify-center"
      style={{ height, backgroundColor: COLORS.border }}
    >
      <View
        className="h-full rounded-full"
        style={{
          width: `${pct}%`,
          backgroundColor: color,
        }}
      />
      {prevPct !== null && (
        <View
          style={{
            position: 'absolute',
            left: `${prevPct}%`,
            width: 2,
            height: height + 2,
            backgroundColor: COLORS.textSecondary,
            opacity: 0.75,
          }}
        />
      )}
    </View>
  );
}
