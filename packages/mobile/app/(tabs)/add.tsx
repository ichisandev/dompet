import { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, ScrollView, Alert } from 'react-native';
import { getDb } from '../../lib/database';
import { uuid } from '../../lib/utils';
import { useRouter } from 'expo-router';
import { ledgerTheme as t } from '../../lib/theme';

export default function AddScreen() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [type, setType] = useState<'Expenses' | 'Income'>('Expenses');
  const [amount, setAmount] = useState('');
  const [accountIdx, setAccountIdx] = useState(0);
  const [categoryIdx, setCategoryIdx] = useState(0);
  const [note, setNote] = useState('');
  const [payee, setPayee] = useState('');

  const handlePayeeChange = async (text: string) => {
    setPayee(text);
    const trimmed = text.trim();
    if (trimmed.length >= 2) {
      const db = await getDb();
      const match = await db.getFirstAsync<any>(
        'SELECT category_id, account_id FROM transactions WHERE payee LIKE ? ORDER BY date DESC LIMIT 1',
        `%${trimmed}%`
      );
      if (match) {
        const cIdx = categories.findIndex((c) => c.id === match.category_id);
        if (cIdx !== -1) setCategoryIdx(cIdx);
        const aIdx = accounts.findIndex((a) => a.id === match.account_id);
        if (aIdx !== -1) setAccountIdx(aIdx);
      }
    }
  };

  useEffect(() => {
    (async () => {
      const db = await getDb();
      setAccounts(await db.getAllAsync('SELECT * FROM accounts WHERE deleted_at IS NULL ORDER BY name'));
      setCategories(await db.getAllAsync('SELECT * FROM categories ORDER BY name'));
    })();
  }, []);

  const save = async () => {
    const amt = parseFloat(amount);
    if (!amt || !accounts.length || !categories.length) {
      Alert.alert('Missing amount', 'Enter an amount before saving');
      return;
    }
    const db = await getDb();
    const finalAmt = type === 'Expenses' ? -Math.abs(amt) : Math.abs(amt);
    await db.runAsync(
      `INSERT INTO transactions (id, account_id, category_id, amount, type, note, payee, date, synced)
       VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), 0)`,
      uuid(),
      accounts[accountIdx].id,
      categories[categoryIdx].id,
      finalAmt,
      type,
      note,
      payee.trim()
    );
    Alert.alert('Saved', 'Transaction recorded locally and queued to sync');
    setAmount('');
    setNote('');
    router.navigate('/');
  };

  return (
    <ScrollView style={s.container}>
      <View style={s.toggleRow}>
        {(['Expenses', 'Income'] as const).map((kind) => (
          <Pressable
            key={kind}
            onPress={() => setType(kind)}
            style={[s.toggle, type === kind && s.toggleActive]}
          >
            <Text style={[s.toggleText, type === kind && s.toggleTextActive]}>{kind}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={s.label}>Payee</Text>
      <TextInput
        style={s.input}
        value={payee}
        onChangeText={handlePayeeChange}
        placeholder="Indomaret"
        placeholderTextColor={t.textMuted}
      />

      <Text style={s.label}>Amount</Text>
      <TextInput
        style={[s.input, s.numInput]}
        keyboardType="numeric"
        value={amount}
        onChangeText={setAmount}
        placeholder="0"
        placeholderTextColor={t.textMuted}
      />

      <Text style={s.label}>Account</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow}>
        {accounts.map((a, i) => (
          <Pressable
            key={a.id}
            onPress={() => setAccountIdx(i)}
            style={[s.chip, accountIdx === i && s.chipActive]}
          >
            <Text style={[s.chipText, accountIdx === i && s.chipTextActive]}>{a.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={s.label}>Category</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chipRow}>
        {categories.map((c, i) => (
          <Pressable
            key={c.id}
            onPress={() => setCategoryIdx(i)}
            style={[s.chip, categoryIdx === i && s.chipActive]}
          >
            <Text style={[s.chipText, categoryIdx === i && s.chipTextActive]}>{c.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={s.label}>Note</Text>
      <TextInput
        style={s.input}
        value={note}
        onChangeText={setNote}
        placeholder="Optional note"
        placeholderTextColor={t.textMuted}
      />

      <Pressable onPress={save} style={s.saveBtn}>
        <Text style={s.saveBtnText}>Save transaction</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg, padding: 16 },
  label: { color: t.textSecondary, fontSize: 13, marginTop: 16, marginBottom: 8 },
  input: {
    backgroundColor: t.surface,
    color: t.text,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: t.border,
  },
  numInput: { fontFamily: t.monoFont, fontVariant: ['tabular-nums'] },
  toggleRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  toggle: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: t.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: t.border,
  },
  toggleActive: { backgroundColor: t.raised, borderColor: t.accent },
  toggleText: { color: t.textSecondary, fontWeight: '500', fontSize: 14 },
  toggleTextActive: { color: t.text },
  chipRow: { flexDirection: 'row', marginBottom: 4 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: t.surface,
    marginRight: 8,
    borderWidth: 1,
    borderColor: t.border,
  },
  chipActive: { backgroundColor: t.raised, borderColor: t.accent },
  chipText: { color: t.textSecondary, fontSize: 13 },
  chipTextActive: { color: t.text, fontWeight: '500' },
  saveBtn: {
    backgroundColor: t.buttonBg,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 40,
  },
  saveBtnText: { color: t.buttonText, fontWeight: '500', fontSize: 15 },
});
