import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import type { NotificationPrefs } from '@/types/lifeOs';

const NOTIF_PREFS_KEY = '@my_life_os/notification_prefs_v1';
const WEEKLY_NOTIF_ID_KEY = '@my_life_os/weekly_notif_id_v1';
const MONTHLY_NOTIF_ID_KEY = '@my_life_os/monthly_notif_id_v1';

const DEFAULT_PREFS: NotificationPrefs = {
  weeklyCheckinReminder: false,
  monthEndReportReminder: false,
};

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

export async function loadNotificationPrefs(): Promise<NotificationPrefs> {
  try {
    const raw = await AsyncStorage.getItem(NOTIF_PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') return true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
}

export async function applyNotificationPrefs(
  prefs: NotificationPrefs
): Promise<{ prefs: NotificationPrefs; notice?: string }> {
  await AsyncStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs));

  if (Platform.OS === 'web') {
    return {
      prefs,
      notice:
        prefs.weeklyCheckinReminder || prefs.monthEndReportReminder
          ? 'Saved preference. Local push reminders activate on iOS & Android builds.'
          : undefined,
    };
  }

  const needsPermission =
    prefs.weeklyCheckinReminder || prefs.monthEndReportReminder;

  if (needsPermission) {
    const granted = await ensurePermission();
    if (!granted) {
      const disabled: NotificationPrefs = {
        weeklyCheckinReminder: false,
        monthEndReportReminder: false,
      };
      await AsyncStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(disabled));
      return {
        prefs: disabled,
        notice: 'Notification permission was denied in system settings.',
      };
    }
  }

  // Cancel previous scheduled notifications before re-registering
  const prevWeeklyId = await AsyncStorage.getItem(WEEKLY_NOTIF_ID_KEY);
  if (prevWeeklyId) {
    await Notifications.cancelScheduledNotificationAsync(prevWeeklyId).catch(
      () => undefined
    );
    await AsyncStorage.removeItem(WEEKLY_NOTIF_ID_KEY);
  }

  const prevMonthlyId = await AsyncStorage.getItem(MONTHLY_NOTIF_ID_KEY);
  if (prevMonthlyId) {
    await Notifications.cancelScheduledNotificationAsync(prevMonthlyId).catch(
      () => undefined
    );
    await AsyncStorage.removeItem(MONTHLY_NOTIF_ID_KEY);
  }

  if (prefs.weeklyCheckinReminder) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'My Life OS · Sunday Check-in',
        body: 'Take 60 seconds to log your 6 life areas, one win, and one friction.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: 1, // Sunday
        hour: 18,
        minute: 30,
      },
    });
    await AsyncStorage.setItem(WEEKLY_NOTIF_ID_KEY, id);
  }

  if (prefs.monthEndReportReminder) {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'My Life OS · Monthly Report Card Ready',
        body: 'Review your month-over-month deltas and set next month’s #1 focus.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: 28,
        hour: 19,
        minute: 0,
      },
    });
    await AsyncStorage.setItem(MONTHLY_NOTIF_ID_KEY, id);
  }

  return { prefs };
}
