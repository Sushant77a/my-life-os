import { Platform } from 'react-native';
import { LifeOsWidgetNative } from '../../modules/life-os-widget';

export function syncHomeWidget(params: {
  overallScore: number;
  overallDelta: number;
  screenTimeText?: string;
}): void {
  if (Platform.OS !== 'android' || !LifeOsWidgetNative) return;
  try {
    const score = params.overallScore.toFixed(1);
    const delta =
      params.overallDelta > 0
        ? `+${params.overallDelta.toFixed(1)}`
        : params.overallDelta.toFixed(1);
    const isPositive = params.overallDelta >= 0;
    LifeOsWidgetNative.updateWidget(
      score,
      delta,
      isPositive,
      params.screenTimeText ?? '—'
    );
  } catch {
    // Non-fatal: widget updates safely skipped if launcher isn't ready
  }
}
