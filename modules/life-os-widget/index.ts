import { requireOptionalNativeModule } from 'expo';

export interface WidgetSnapshot {
  score: string; // e.g. "7.8"
  delta: string; // e.g. "+0.4 vs last mo"
  isPositive: boolean;
  screenTime: string; // e.g. "3h 14m" or "—"
}

interface LifeOsWidgetNativeModule {
  updateWidget(
    score: string,
    delta: string,
    isPositive: boolean,
    screenTime: string
  ): void;
}

export const LifeOsWidgetNative =
  requireOptionalNativeModule<LifeOsWidgetNativeModule>('LifeOsWidget');
