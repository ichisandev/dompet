import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { API_URL } from '../lib/sync';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function registerPush() {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return;
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    await fetch(`${API_URL.replace('/api', '')}/api/settings/push-token`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  } catch {}
}

export default function Layout() {
  useEffect(() => { registerPush(); }, []);

  return (
    <Tabs screenOptions={{ headerStyle: { backgroundColor: '#111' }, headerTintColor: '#fff', tabBarStyle: { backgroundColor: '#111', borderTopColor: '#333' }, tabBarActiveTintColor: '#3b82f6' }}>
      <Tabs.Screen name="index" options={{ title: 'Transactions', tabBarLabel: '💸 Transactions' }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarLabel: '➕ Add' }} />
      <Tabs.Screen name="sync" options={{ title: 'Sync', tabBarLabel: '🔄 Sync' }} />
    </Tabs>
  );
}
