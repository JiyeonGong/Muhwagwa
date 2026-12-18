import * as Notifications from 'expo-notifications';

import type { Challenge } from '@/data/db';
import { planReminders } from '@/domain/reminder';

// 앱을 보고 있을 때도 알림 배너를 보여 준다.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function hasPermission(): Promise<boolean> {
  const { granted } = await Notifications.getPermissionsAsync();
  return granted;
}

/** 알림 시간을 고를 때만 권한을 묻는다. */
export async function askPermission(): Promise<boolean> {
  if (await hasPermission()) return true;
  const { granted } = await Notifications.requestPermissionsAsync();
  return granted;
}

/**
 * 진행 중인 도전에 맞춰 예약된 알림을 모두 새로 맞춘다.
 * 앱을 열 때와 체크할 때마다 부르면 된다 (오늘 했으면 오늘 알림은 빠진다).
 */
export async function syncReminders(challenge: Challenge | null, now = new Date()): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!challenge?.reminder || challenge.finishedAt) return;
    if (!(await hasPermission())) return;
    const plan = planReminders(
      {
        startDate: challenge.startDate,
        checkedDates: challenge.checkedDates,
        action: challenge.action,
        cue: challenge.cue,
        time: challenge.reminder,
      },
      now,
    );
    for (const r of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: '무화과', body: r.body },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at },
      });
    }
  } catch (e) {
    // 알림이 안 돼도 앱 사용은 막지 않는다.
    console.warn('알림 예약 실패', e);
  }
}
