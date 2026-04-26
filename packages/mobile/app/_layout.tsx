import { Tabs } from 'expo-router';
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

export default function Layout() {
  useEffect(() => { registerPush(); }, []);

  return (
    <Tabs screenOptions={{ headerStyle: { backgroundColor: '#111' }, headerTintColor: '#fff', tabBarStyle: { backgroundColor: '#111', borderTopColor: '#333' }, tabBarActiveTintColor: '#3b82f6' }}>
      <Tabs.Screen name="dashboard" options={{ title: 'Dashboard', tabBarLabel: '📊 Dashboard' }} />
      <Tabs.Screen name="index" options={{ title: 'Transactions', tabBarLabel: '💸 Txns' }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarLabel: '➕ Add' }} />
      <Tabs.Screen name="sync" options={{ title: 'Sync', tabBarLabel: '🔄 Sync' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarLabel: '⚙️ Setup' }} />
    </Tabs>
  );
}
