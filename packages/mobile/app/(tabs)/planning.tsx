import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { getApiUrl } from '../../lib/sync';

type Section = 'budgets' | 'goals' | 'recurring';

export default function PlanningScreen() {
  const [section, setSection] = useState<Section>('budgets');
  const [data, setData] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const url = await getApiUrl();
      const res = await fetch(`${url}/${section}`);
      setData(await res.json());
    } catch {}
  }, [section]);

  useEffect(() => { load(); }, [load]);
  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };
  const fmt = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;

  const tabs: { key: Section; label: string; icon: string }[] = [
    { key: 'budgets', label: 'Budgets', icon: 'pie-chart' },
    { key: 'goals', label: 'Goals', icon: 'target' },
    { key: 'recurring', label: 'Recurring', icon: 'repeat' },
  ];

  return (
    <View style={s.container}>
      <View style={s.tabs}>
        {tabs.map(t => (
          <TouchableOpacity key={t.key} onPress={() => setSection(t.key)} style={[s.tab, section === t.key && s.tabActive]}>
            <Feather name={t.icon as any} size={16} color={section === t.key ? '#3b82f6' : '#666'} />
            <Text style={[s.tabText, section === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
        renderItem={({ item }) => {
          if (section === 'budgets') {
            const pct = Math.min(item.percent || 0, 100);
            const color = pct >= 100 ? '#f87171' : pct >= item.threshold ? '#fbbf24' : '#4ade80';
            return (
              <View style={s.card}>
                <View style={s.row}><Text style={s.name}>{item.name}</Text><Text style={{ color, fontWeight: '700' }}>{item.percent}%</Text></View>
                <Text style={s.sub}>{fmt(item.spent)} / {fmt(item.amount)}</Text>
                <View style={s.bar}><View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} /></View>
              </View>
            );
          }
          if (section === 'goals') {
            const pct = item.targetAmount > 0 ? Math.min(Math.round((item.savedAmount / item.targetAmount) * 100), 100) : 0;
            return (
              <View style={s.card}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={s.sub}>{fmt(item.savedAmount)} / {fmt(item.targetAmount)} · {pct}%</Text>
                <View style={s.bar}><View style={[s.barFill, { width: `${pct}%`, backgroundColor: '#3b82f6' }]} /></View>
              </View>
            );
          }
          // recurring
          return (
            <View style={[s.card, !item.enabled && { opacity: 0.5 }]}>
              <View style={s.row}>
                <Text style={s.name}>{item.note || item.category?.name}</Text>
                <Text style={{ color: item.amount >= 0 ? '#4ade80' : '#f87171', fontWeight: '600' }}>{fmt(item.amount)}</Text>
              </View>
              <Text style={s.sub}>{item.frequency} · day {item.dayOfMonth} · {item.enabled ? '●' : '○'}</Text>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={s.empty}>No {section} yet</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#222' },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12 },
  tabActive: { borderBottomWidth: 2, borderBottomColor: '#3b82f6' },
  tabText: { color: '#666', fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: '#3b82f6' },
  card: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#222' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: '#eee', fontSize: 15, fontWeight: '600' },
  sub: { color: '#666', fontSize: 12, marginTop: 4 },
  bar: { height: 6, backgroundColor: '#222', borderRadius: 3, marginTop: 8 },
  barFill: { height: 6, borderRadius: 3 },
  empty: { color: '#555', textAlign: 'center', marginTop: 40 },
});
