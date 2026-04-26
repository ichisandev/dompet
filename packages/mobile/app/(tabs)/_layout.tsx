import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: '#111' }, headerTintColor: '#fff',
      tabBarStyle: { backgroundColor: '#111', borderTopColor: '#222', height: 56, paddingBottom: 4 },
      tabBarActiveTintColor: '#3b82f6', tabBarInactiveTintColor: '#666',
      tabBarLabelStyle: { fontSize: 11 },
    }}>
      <Tabs.Screen name="dashboard" options={{ title: 'Dashboard', tabBarIcon: ({ color, size }) => <Feather name="bar-chart-2" size={size} color={color} /> }} />
      <Tabs.Screen name="transactions" options={{ title: 'Transactions', tabBarIcon: ({ color, size }) => <Feather name="list" size={size} color={color} /> }} />
      <Tabs.Screen name="add" options={{ title: 'Add', tabBarIcon: ({ color, size }) => <Feather name="plus-circle" size={size} color={color} /> }} />
      <Tabs.Screen name="planning" options={{ title: 'Planning', tabBarIcon: ({ color, size }) => <Feather name="target" size={size} color={color} /> }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: ({ color, size }) => <Feather name="menu" size={size} color={color} /> }} />
      <Tabs.Screen name="sync" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
