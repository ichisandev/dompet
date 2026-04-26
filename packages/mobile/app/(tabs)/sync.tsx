import { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { syncDown, syncUp } from '../../lib/sync';

export default function SyncScreen() {
  const [status, setStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const doSync = async () => {
    setSyncing(true);
    setStatus('Pushing local changes...');
    const upOk = await syncUp();
    setStatus(upOk ? 'Push done. Pulling from server...' : 'Push failed (offline?). Pulling...');
    const downOk = await syncDown();
    setStatus(downOk ? '✓ Sync complete!' : '✗ Could not reach server. Data is safe locally.');
    setSyncing(false);
  };

  return (
    <View style={s.container}>
      <Text style={s.title}>Sync with Server</Text>
      <Text style={s.desc}>Push local transactions to your server and pull the latest data. Works over Tailscale.</Text>

      <Pressable onPress={doSync} disabled={syncing} style={[s.btn, syncing && { opacity: 0.5 }]}>
        <Text style={s.btnText}>{syncing ? 'Syncing...' : '🔄 Sync Now'}</Text>
      </Pressable>

      {status ? <Text style={s.status}>{status}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a', padding: 24, justifyContent: 'center' },
  title: { color: '#fff', fontSize: 22, fontWeight: '700', textAlign: 'center' },
  desc: { color: '#666', fontSize: 14, textAlign: 'center', marginTop: 8, marginBottom: 32, lineHeight: 20 },
  btn: { backgroundColor: '#3b82f6', padding: 16, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  status: { color: '#999', textAlign: 'center', marginTop: 24, fontSize: 14 },
});
