import { Tabs } from 'expo-router';

export default function Layout() {
  return (
    <Tabs screenOptions={{ headerStyle: { backgroundColor: '#111' }, headerTintColor: '#fff', tabBarStyle: { backgroundColor: '#111', borderTopColor: '#333' }, tabBarActiveTintColor: '#3b82f6' }}>
      <Tabs.Screen name="index" options={{ title: 'Transactions', tabBarLabel: '💸 Transactions' }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarLabel: '➕ Add' }} />
      <Tabs.Screen name="sync" options={{ title: 'Sync', tabBarLabel: '🔄 Sync' }} />
    </Tabs>
  );
}
