import { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { syncDown, syncUp } from '../../lib/sync';
import { ledgerTheme as t } from '../../lib/theme';

export default function SyncScreen() {
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const doSync = async () => {
    setSyncing(true);
    setStatus('Pushing local changes');
    const upOk = await syncUp();
    setStatus(upOk ? 'Pulling latest ledger entries' : 'Push skipped — pulling from server');
    const downOk = await syncDown();
    setStatus(downOk ? 'Sync complete' : 'Could not reach server — local data is safe');
    setSyncing(false);
  };

  return (
    <View style={s.container}>
      <Text style={s.title}>Sync with server</Text>
      <Text style={s.desc}>
        Push offline transactions to your Dompet server and pull the latest accounts and entries.
      </Text>

      <Pressable onPress={doSync} disabled={syncing} style={[s.btn, syncing && { opacity: 0.5 }]}>
        <Text style={s.btnText}>{syncing ? 'Syncing' : 'Sync now'}</Text>
      </Pressable>

      {status ? <Text style={s.status}>{status}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg, padding: 24, justifyContent: 'center' },
  title: { color: t.text, fontSize: 22, fontWeight: '500', textAlign: 'center' },
  desc: {
    color: t.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
    lineHeight: 20,
  },
  btn: {
    backgroundColor: t.buttonBg,
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  btnText: { color: t.buttonText, fontWeight: '500', fontSize: 15 },
  status: {
    color: t.textSecondary,
    textAlign: 'center',
    marginTop: 24,
    fontSize: 13,
    fontFamily: t.monoFont,
  },
});
