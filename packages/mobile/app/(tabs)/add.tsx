import { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { getDb } from '../../lib/database';
import { uuid } from '../../lib/utils';
import { useRouter } from 'expo-router';

export default function AddScreen() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [type, setType] = useState<'Expenses' | 'Income'>('Expenses');
  const [amount, setAmount] = useState('');
  const [accountIdx, setAccountIdx] = useState(0);
  const [categoryIdx, setCategoryIdx] = useState(0);
  const [note, setNote] = useState('');

  useEffect(() => {
    (async () => {
      const db = await getDb();
      setAccounts(await db.getAllAsync('SELECT * FROM accounts WHERE deleted_at IS NULL ORDER BY name'));
      setCategories(await db.getAllAsync('SELECT * FROM categories ORDER BY name'));
    })();
  }, []);

  const save = async () => {
    const amt = parseFloat(amount);
    if (!amt || !accounts.length || !categories.length) { Alert.alert('Error', 'Fill in amount'); return; }
    const db = await getDb();
    const finalAmt = type === 'Expenses' ? -Math.abs(amt) : Math.abs(amt);
    await db.runAsync(
      `INSERT INTO transactions (id, account_id, category_id, amount, type, note, date, synced, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, datetime('now'))`,
      uuid(), accounts[accountIdx].id, categories[categoryIdx].id, finalAmt, type, note, new Date().toISOString()
    );
    Alert.alert('Saved', 'Transaction added (will sync when online)');
    setAmount(''); setNote('');
    router.navigate('/');
  };

  return (
    <ScrollView style={s.container}>
      {/* Type toggle */}
      <View style={s.toggleRow}>
        {(['Expenses', 'Income'] as const).map((t) => (
          <Pressable key={t} onPress={() => setType(t)} style={[s.toggle, type === t && s.toggleActive]}>
            <Text style={[s.toggleText, type === t && s.toggleTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={s.label}>Amount</Text>
      <TextInput style={s.input} keyboardType="numeric" value={amount} onChangeText={setAmount} placeholder="0" placeholderTextColor="#555" />

      <Text style={s.label}>Account</Text>
      <ScrollView horizontal style={s.chipRow}>
        {accounts.map((a, i) => (
          <Pressable key={a.id} onPress={() => setAccountIdx(i)} style={[s.chip, accountIdx === i && s.chipActive]}>
            <Text style={[s.chipText, accountIdx === i && s.chipTextActive]}>{a.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={s.label}>Category</Text>
      <ScrollView horizontal style={s.chipRow}>
        {categories.map((c, i) => (
          <Pressable key={c.id} onPress={() => setCategoryIdx(i)} style={[s.chip, categoryIdx === i && s.chipActive]}>
            <Text style={[s.chipText, categoryIdx === i && s.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={s.label}>Note</Text>
      <TextInput style={s.input} value={note} onChangeText={setNote} placeholder="Optional note" placeholderTextColor="#555" />

      <Pressable onPress={save} style={s.saveBtn}>
        <Text style={s.saveBtnText}>Save Transaction</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', padding: 16 },
  label: { color: '#999', fontSize: 12, marginTop: 16, marginBottom: 6 },
  input: { backgroundColor: '#1a1a1a', color: '#fff', borderRadius: 8, padding: 12, fontSize: 16, borderWidth: 1, borderColor: '#333' },
  toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  toggle: { flex: 1, padding: 12, borderRadius: 8, backgroundColor: '#1a1a1a', alignItems: 'center', borderWidth: 1, borderColor: '#333' },
  toggleActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  toggleText: { color: '#999', fontWeight: '600' },
  toggleTextActive: { color: '#fff' },
  chipRow: { flexDirection: 'row', marginBottom: 4 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, backgroundColor: '#1a1a1a', marginRight: 8, borderWidth: 1, borderColor: '#333' },
  chipActive: { backgroundColor: '#3b82f6', borderColor: '#3b82f6' },
  chipText: { color: '#999', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  saveBtn: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 24, marginBottom: 40 },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
