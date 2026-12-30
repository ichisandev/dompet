import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { getApiUrl } from '../../lib/sync';
import { ledgerTheme as t } from '../../lib/theme';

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

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const fmt = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;

  const tabs: { key: Section; label: string; icon: string }[] = [
    { key: 'budgets', label: 'Budgets', icon: 'pie-chart' },
    { key: 'goals', label: 'Goals', icon: 'target' },
    { key: 'recurring', label: 'Recurring', icon: 'repeat' },
  ];

  return (
    <View style={s.container}>
      <View style={s.tabs}>
        {tabs.map((tab) => {
          const active = section === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setSection(tab.key)}
              style={[s.tab, active && s.tabActive]}
            >
              <Feather name={tab.icon as any} size={16} color={active ? t.text : t.textMuted} />
              <Text style={[s.tabText, active && s.tabTextActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={data}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} />
        }
        renderItem={({ item }) => {
          if (section === 'budgets') {
            const pct = Math.min(item.percent || 0, 100);
            const color =
              pct >= 100 ? t.negative : pct >= item.threshold ? t.accent : t.positive;
            return (
              <View style={s.card}>
                <View style={s.row}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={[s.figure, { color }]}>{item.percent}%</Text>
                </View>
                <Text style={s.sub}>
                  {fmt(item.spent)} / {fmt(item.amount)}
                </Text>
                <View style={s.bar}>
                  <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} />
                </View>
              </View>
            );
          }
          if (section === 'goals') {
            const pct =
              item.targetAmount > 0
                ? Math.min(Math.round((item.savedAmount / item.targetAmount) * 100), 100)
                : 0;
            const color = pct >= 100 ? t.positive : t.accent;
            return (
              <View style={s.card}>
                <View style={s.row}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={[s.figure, { color }]}>{pct}%</Text>
                </View>
                <Text style={s.sub}>
                  {fmt(item.savedAmount)} / {fmt(item.targetAmount)}
                </Text>
                <View style={s.bar}>
                  <View style={[s.barFill, { width: `${pct}%`, backgroundColor: color }]} />
                </View>
              </View>
            );
          }
          return (
            <View style={[s.card, !item.enabled && { opacity: 0.45 }]}>
              <View style={s.row}>
                <Text style={s.name}>{item.note || item.category?.name}</Text>
                <Text
                  style={[
                    s.figure,
                    { color: item.amount >= 0 ? t.positive : t.negative },
                  ]}
                >
                  {fmt(item.amount)}
                </Text>
              </View>
              <Text style={s.sub}>
                {item.frequency} · day {item.dayOfMonth} · {item.enabled ? 'Active' : 'Paused'}
              </Text>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={s.empty}>No {section} yet</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: t.border },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  tabActive: { borderBottomWidth: 2, borderBottomColor: t.accent },
  tabText: { color: t.textMuted, fontSize: 13, fontWeight: '500' },
  tabTextActive: { color: t.text },
  card: { padding: 16, borderBottomWidth: 1, borderBottomColor: t.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { color: t.text, fontSize: 15, fontWeight: '500' },
  figure: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  sub: {
    color: t.textMuted,
    fontSize: 12,
    marginTop: 4,
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  bar: { height: 6, backgroundColor: t.raised, borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 4 },
  empty: { color: t.textMuted, textAlign: 'center', marginTop: 48, fontSize: 14 },
});
