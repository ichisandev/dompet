import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../../lib/sync';

export default function MoreScreen() {
  const [categories, setCategories] = useState<any[]>([]);
  const [labels, setLabels] = useState<any[]>([]);
  const [payees, setPayees] = useState<any[]>([]);
  const [section, setSection] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const url = await getApiUrl();
      const [cRes, lRes, pRes] = await Promise.all([
        fetch(`${url}/categories`), fetch(`${url}/labels`), fetch(`${url}/payees`),
      ]);
      setCategories(await cRes.json());
      setLabels(await lRes.json());
      setPayees(await pRes.json());
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  const fmt = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;

  const menuItems: { key: string; label: string; icon: string; onPress?: () => void }[] = [
    { key: 'categories', label: `Categories (${categories.length})`, icon: 'tag' },
    { key: 'labels', label: `Labels (${labels.length})`, icon: 'bookmark' },
    { key: 'payees', label: `Payees (${payees.length})`, icon: 'users' },
    { key: 'sep1', label: '', icon: '' },
    { key: 'reconcile', label: 'Reconcile', icon: 'check-square', onPress: () => {} },
    { key: 'sync', label: 'Sync', icon: 'refresh-cw', onPress: () => router.push('/(tabs)/sync') },
    { key: 'settings', label: 'Settings', icon: 'settings', onPress: () => router.push('/(tabs)/settings') },
  ];

  return (
    <ScrollView style={s.container}>
      {menuItems.map(item => {
        if (item.key.startsWith('sep')) return <View key={item.key} style={s.sep} />;
        const active = section === item.key;
        return (
          <View key={item.key}>
            <TouchableOpacity style={s.menuItem} onPress={item.onPress || (() => setSection(active ? null : item.key))}>
              <Feather name={item.icon as any} size={18} color={active ? '#3b82f6' : '#888'} />
              <Text style={[s.menuText, active && { color: '#3b82f6' }]}>{item.label}</Text>
              <Feather name={active ? 'chevron-up' : 'chevron-right'} size={16} color="#555" />
            </TouchableOpacity>
            {active && item.key === 'categories' && categories.map(c => (
              <View key={c.id} style={s.subItem}><Text style={s.subText}>{c.name}</Text></View>
            ))}
            {active && item.key === 'labels' && labels.map(l => (
              <View key={l.id} style={s.subItem}><Text style={s.subText}>{l.name}</Text></View>
            ))}
            {active && item.key === 'payees' && payees.map((p, i) => (
              <View key={i} style={s.subItem}>
                <Text style={s.subText}>{p.name}</Text>
                <Text style={{ color: p.total >= 0 ? '#4ade80' : '#f87171', fontSize: 13 }}>{fmt(p.total)}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111' },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: '#222' },
  menuText: { flex: 1, color: '#ccc', fontSize: 15, fontWeight: '500' },
  sep: { height: 8, backgroundColor: '#0a0a0a' },
  subItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 32, borderBottomWidth: 1, borderBottomColor: '#1a1a1a' },
  subText: { color: '#888', fontSize: 14 },
});
