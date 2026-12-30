import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useEffect, useCallback } from 'react';
import { getApiUrl } from '../../lib/sync';
import { ledgerTheme as t } from '../../lib/theme';

export default function MoreScreen() {
  const [categories, setCategories] = useState<any[]>([]);
  const [labels, setLabels] = useState<any[]>([]);
  const [payees, setPayees] = useState<any[]>([]);
  const [section, setSection] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const url = await getApiUrl();
      const [cRes, lRes, pRes] = await Promise.all([
        fetch(`${url}/categories`),
        fetch(`${url}/labels`),
        fetch(`${url}/payees`),
      ]);
      setCategories(await cRes.json());
      setLabels(await lRes.json());
      setPayees(await pRes.json());
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const fmt = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;

  const menuItems: { key: string; label: string; count?: number; icon: string; onPress?: () => void }[] = [
    { key: 'categories', label: 'Categories', count: categories.length, icon: 'tag' },
    { key: 'labels', label: 'Labels', count: labels.length, icon: 'bookmark' },
    { key: 'payees', label: 'Payees', count: payees.length, icon: 'users' },
    { key: 'sep1', label: '', icon: '' },
    { key: 'reconcile', label: 'Reconcile', icon: 'check-square', onPress: () => {} },
    { key: 'sync', label: 'Sync', icon: 'refresh-cw', onPress: () => router.push('/(tabs)/sync') },
    { key: 'settings', label: 'Settings', icon: 'settings', onPress: () => router.push('/(tabs)/settings') },
  ];

  return (
    <ScrollView style={s.container}>
      {menuItems.map((item) => {
        if (item.key.startsWith('sep')) return <View key={item.key} style={s.sep} />;
        const active = section === item.key;
        return (
          <View key={item.key}>
            <TouchableOpacity
              style={s.menuItem}
              onPress={item.onPress || (() => setSection(active ? null : item.key))}
            >
              <Feather name={item.icon as any} size={16} color={active ? t.accent : t.textMuted} />
              <Text style={[s.menuText, active && { color: t.text }]}>{item.label}</Text>
              {item.count !== undefined && <Text style={s.count}>{item.count}</Text>}
              <Feather name={active ? 'chevron-up' : 'chevron-right'} size={16} color={t.textMuted} />
            </TouchableOpacity>
            {active &&
              item.key === 'categories' &&
              categories.map((c) => (
                <View key={c.id} style={s.subItem}>
                  <Text style={s.subText}>{c.name}</Text>
                </View>
              ))}
            {active &&
              item.key === 'labels' &&
              labels.map((l) => (
                <View key={l.id} style={s.subItem}>
                  <Text style={s.subText}>{l.name}</Text>
                </View>
              ))}
            {active &&
              item.key === 'payees' &&
              payees.map((p, i) => (
                <View key={i} style={s.subItem}>
                  <Text style={s.subText}>{p.name}</Text>
                  <Text
                    style={[
                      s.subAmount,
                      { color: p.total >= 0 ? t.positive : t.negative },
                    ]}
                  >
                    {fmt(p.total)}
                  </Text>
                </View>
              ))}
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: t.border,
  },
  menuText: { flex: 1, color: t.textSecondary, fontSize: 15, fontWeight: '500' },
  count: {
    color: t.textMuted,
    fontSize: 12,
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  sep: { height: 8, backgroundColor: t.bgDeep },
  subItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 32,
    backgroundColor: t.surface,
    borderBottomWidth: 1,
    borderBottomColor: t.border,
  },
  subText: { color: t.textSecondary, fontSize: 14 },
  subAmount: {
    fontSize: 13,
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
});
