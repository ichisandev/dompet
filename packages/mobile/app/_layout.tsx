import { Stack } from 'expo-router';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { getApiUrl } from '../lib/sync';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function registerPush() {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    const url = await getApiUrl();
    const base = url.replace(/\/api$/, '');
    await fetch(`${base}/api/settings/push-token`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  } catch {}
}

export default function RootLayout() {
  useEffect(() => { registerPush(); }, []);
  return <Stack screenOptions={{ headerShown: false }} />;
}
