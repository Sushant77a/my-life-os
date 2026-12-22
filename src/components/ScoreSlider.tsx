import React, { useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Pressable,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { COLORS, TABULAR_NUMS } from '@/theme/tokens';

interface ScoreSliderProps {
  value: number; // 0-100
  onChange: (value: number) => void;
  accentColor?: string;
  step?: number;
  showStepButtons?: boolean;
  compact?: boolean;
}

export function ScoreSlider({
  value,
  onChange,
  accentColor = COLORS.accent,
  step = 1,
  showStepButtons = false,
  compact = false,
}: ScoreSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const startValueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const clampAndSnap = (raw: number) => {
    const snapped = Math.round(raw / step) * step;
    return Math.max(0, Math.min(100, snapped));
  };

  const handleLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    trackWidthRef.current = w;
    setTrackWidth(w);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const width = trackWidthRef.current;
          if (width <= 0) return;
          const x = evt.nativeEvent.locationX;
          const next = clampAndSnap((x / width) * 100);
          startValueRef.current = next;
          onChangeRef.current(next);
        },
        onPanResponderMove: (_, gestureState) => {
          const width = trackWidthRef.current;
          if (width <= 0) return;
          const deltaPercent = (gestureState.dx / width) * 100;
          const next = clampAndSnap(startValueRef.current + deltaPercent);
          onChangeRef.current(next);
        },
      }),
    [step]
  );

  const clampedValue = Math.max(0, Math.min(100, Math.round(value)));
  const thumbSize = compact ? 18 : 22;
  const thumbOffset =
    trackWidth > 0
      ? Math.max(
          0,
          Math.min(
            trackWidth - thumbSize,
            (clampedValue / 100) * trackWidth - thumbSize / 2
          )
        )
      : 0;

  return (
    <View className="flex-row items-center gap-2.5">
      {showStepButtons && (
        <Pressable
          onPress={() => onChange(clampAndSnap(clampedValue - 5))}
          hitSlop={6}
          className="w-7 h-7 rounded-full bg-obsidian border border-hairline items-center justify-center active:opacity-75"
          accessibilityLabel="Decrease by 5 percent"
        >
          <Minus size={13} color={COLORS.textSecondary} />
        </Pressable>
      )}

      <View
        onLayout={handleLayout}
        {...panResponder.panHandlers}
        className="flex-1 justify-center"
        style={{ height: compact ? 28 : 34 }}
      >
        <View
          className="w-full rounded-full overflow-hidden"
          style={{
            height: compact ? 6 : 8,
            backgroundColor: COLORS.border,
          }}
        >
          <View
            className="h-full rounded-full"
            style={{
              width: `${clampedValue}%`,
              backgroundColor: accentColor,
            }}
          />
        </View>

        {trackWidth > 0 && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: thumbOffset,
              width: thumbSize,
              height: thumbSize,
              borderRadius: thumbSize / 2,
              backgroundColor: COLORS.textPrimary,
              borderWidth: 2.5,
              borderColor: accentColor,
              shadowColor: '#000',
              shadowOpacity: 0.35,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 2 },
              elevation: 3,
            }}
          />
        )}
      </View>

      {showStepButtons && (
        <Pressable
          onPress={() => onChange(clampAndSnap(clampedValue + 5))}
          hitSlop={6}
          className="w-7 h-7 rounded-full bg-obsidian border border-hairline items-center justify-center active:opacity-75"
          accessibilityLabel="Increase by 5 percent"
        >
          <Plus size={13} color={COLORS.textSecondary} />
        </Pressable>
      )}

      {!showStepButtons && (
        <Text
          className="text-muted text-xs font-medium w-9 text-right"
          style={TABULAR_NUMS}
        >
          {clampedValue}%
        </Text>
      )}
    </View>
  );
}
