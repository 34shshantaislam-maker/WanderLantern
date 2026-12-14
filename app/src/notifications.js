import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { api } from './api';
import { cache } from './storage';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false,
    shouldShowBanner: true, shouldShowList: true,
  }),
});

export async function notificationStatus() {
  try {
    const settings = await Notifications.getPermissionsAsync();
    return settings.status;
  } catch { return 'unavailable'; }
}

// Ask permission, register the Expo push token with our API when available,
// and remember the choice. Remote push needs a dev/production build + EAS
// project ID; in Expo Go (Android) only local notifications work — we say so.
export async function enableNotifications() {
  const current = await Notifications.getPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') return { status, remote: false, reason: 'permission-denied' };
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('bookings', {
      name: 'Booking reminders', importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  await cache.set('notificationsEnabled', true);
  const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
  if (!projectId) return { status, remote: false, reason: 'no-eas-project-id' };
  try {
    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    await api('/api/push-tokens', { method: 'POST', body: { token, platform: Platform.OS } });
    await cache.set('pushToken', token);
    return { status, remote: true, token };
  } catch (e) {
    return { status, remote: false, reason: e.message };
  }
}

export async function disableNotifications() {
  await cache.set('notificationsEnabled', false);
  const token = await cache.get('pushToken', null);
  if (token) {
    try { await api('/api/push-tokens', { method: 'DELETE', body: { token } }); } catch {}
    await cache.remove('pushToken');
  }
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

// Local reminder the day before the tour (works offline, no server needed).
export async function scheduleBookingReminder(booking, lang = 'en') {
  try {
    if (!(await cache.get('notificationsEnabled', false))) return null;
    const tourDate = new Date(`${booking.date}T08:00:00`);
    const remindAt = new Date(tourDate.getTime() - 24 * 60 * 60 * 1000);
    if (remindAt <= new Date()) return null;
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: lang === 'bn' ? 'কাল আপনার ট্যুর!' : 'Your tour is tomorrow!',
        body: `${booking.tourName} · ${booking.date} · ${booking.id}`,
        data: { bookingId: booking.id },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: remindAt, channelId: 'bookings' },
    });
  } catch { return null; }
}
