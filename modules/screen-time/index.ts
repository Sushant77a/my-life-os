import { requireOptionalNativeModule } from 'expo';

export interface NativeScreenTimeDay {
  date: string; // YYYY-MM-DD
  label: string; // Mon, Tue, ...
  minutes: number;
}

export interface NativeScreenTimeSummary {
  totalMinutesToday: number;
  yesterdayMinutes: number;
  daily: NativeScreenTimeDay[];
}

interface ScreenTimeNativeModule {
  hasUsageAccess(): boolean;
  openUsageAccessSettings(): void;
  getScreenTimeSummary(days?: number): Promise<NativeScreenTimeSummary>;
}

export const ScreenTimeNative =
  requireOptionalNativeModule<ScreenTimeNativeModule>('ScreenTime');
