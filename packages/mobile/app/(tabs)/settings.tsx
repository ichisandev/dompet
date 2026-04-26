import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { getApiUrl, setApiUrl } from '../../lib/sync';

export default function SettingsScreen() {
  const [url, setUrl] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => { getApiUrl().then(setUrl); }, []);

  const save = async () => {
    await setApiUrl(url.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const testConnection = async () => {
    try {
      const base = url.trim().replace(/\/api$/, '');
      const res = await fetch(`${base}/health`);
      const data = await res.json();
      Alert.alert('Connection', data.status === 'ok' ? '✅ Connected!' : '❌ Server error');
    } catch {
      Alert.alert('Connection', '❌ Cannot reach server');
    }
  };

  return (
    <View style={s.container}>
      <Text style={s.label}>Server API URL</Text>
      <TextInput
        style={s.input}
        value={url}
        onChangeText={setUrl}
        placeholder="http://192.168.1.100:3000/api"
        placeholderTextColor="#666"
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={s.row}>
        <TouchableOpacity style={s.btn} onPress={save}>
          <Text style={s.btnText}>{saved ? '✓ Saved' : 'Save'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.btnSecondary]} onPress={testConnection}>
          <Text style={s.btnTextSecondary}>Test Connection</Text>
        </TouchableOpacity>
      </View>

      <Text style={[s.label, { marginTop: 30 }]}>About</Text>
      <Text style={s.hint}>Dompet — Self-hosted personal finance manager</Text>
      <Text style={s.hint}>Set the URL to your Dompet server, then go to Sync to pull your data.</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111', padding: 20 },
  label: { color: '#888', fontSize: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 1 },
  input: { backgroundColor: '#222', color: '#fff', padding: 14, borderRadius: 10, fontSize: 16, borderWidth: 1, borderColor: '#333' },
  row: { flexDirection: 'row', gap: 10, marginTop: 12 },
  btn: { backgroundColor: '#3b82f6', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 10, flex: 1, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '600' },
  btnSecondary: { backgroundColor: '#222', borderWidth: 1, borderColor: '#333' },
  btnTextSecondary: { color: '#888', fontWeight: '600' },
  hint: { color: '#555', fontSize: 13, marginTop: 4 },
});
