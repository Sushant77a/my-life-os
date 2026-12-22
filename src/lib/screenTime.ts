import { Platform } from 'react-native';
import {
  ScreenTimeNative,
  type NativeScreenTimeDay,
} from '../../modules/screen-time';

export type ScreenTimeStatus =
  | 'live'
  | 'needs_permission'
  | 'preview';

export interface ScreenTimeData {
  status: ScreenTimeStatus;
  totalMinutesToday: number;
  yesterdayMinutes: number;
  daily: NativeScreenTimeDay[];
}

const PREVIEW_DAYS: NativeScreenTimeDay[] = [
  { date: '2026-12-16', label: 'W', minutes: 245 },
  { date: '2026-12-17', label: 'T', minutes: 212 },
  { date: '2026-12-18', label: 'F', minutes: 268 },
  { date: '2026-12-19', label: 'S', minutes: 294 },
  { date: '2026-12-20', label: 'S', minutes: 230 },
  { date: '2026-12-21', label: 'M', minutes: 226 },
  { date: '2026-12-22', label: 'T', minutes: 194 },
];

export function formatDuration(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function canUseNativeScreenTime(): boolean {
  return Platform.OS === 'android' && Boolean(ScreenTimeNative);
}

export function openUsageAccessSettings(): void {
  if (Platform.OS === 'android' && ScreenTimeNative) {
    ScreenTimeNative.openUsageAccessSettings();
  }
}

export async function loadScreenTime(days = 7): Promise<ScreenTimeData> {
  if (Platform.OS === 'android' && ScreenTimeNative) {
    const granted = ScreenTimeNative.hasUsageAccess();
    if (!granted) {
      return {
        status: 'needs_permission',
        totalMinutesToday: 0,
        yesterdayMinutes: 0,
        daily: [],
      };
    }

    try {
      const summary = await ScreenTimeNative.getScreenTimeSummary(days);
      return {
        status: 'live',
        totalMinutesToday: summary.totalMinutesToday,
        yesterdayMinutes: summary.yesterdayMinutes,
        daily: summary.daily,
      };
    } catch {
      return {
        status: 'needs_permission',
        totalMinutesToday: 0,
        yesterdayMinutes: 0,
        daily: [],
      };
    }
  }

  // Subtle preview when running in web, iOS, or Expo Go (without the Android dev build)
  return {
    status: 'preview',
    totalMinutesToday: PREVIEW_DAYS[PREVIEW_DAYS.length - 1].minutes,
    yesterdayMinutes: PREVIEW_DAYS[PREVIEW_DAYS.length - 2].minutes,
    daily: PREVIEW_DAYS,
  };
}
