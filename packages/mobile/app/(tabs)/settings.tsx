import { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { getApiUrl, setApiUrl } from '../../lib/sync';
import { ledgerTheme as t } from '../../lib/theme';

export default function SettingsScreen() {
  const [url, setUrl] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getApiUrl().then(setUrl);
  }, []);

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
      Alert.alert(
        'Connection',
        data.status === 'ok' ? 'Connected to server' : 'Server returned an error'
      );
    } catch {
      Alert.alert('Connection', 'Could not reach server');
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
        placeholderTextColor={t.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <View style={s.row}>
        <TouchableOpacity style={s.btn} onPress={save}>
          <Text style={s.btnText}>{saved ? 'Saved' : 'Save'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.btn, s.btnSecondary]} onPress={testConnection}>
          <Text style={s.btnTextSecondary}>Test connection</Text>
        </TouchableOpacity>
      </View>

      <Text style={[s.label, { marginTop: 32 }]}>About</Text>
      <Text style={s.hint}>Dompet — self-hosted personal finance ledger</Text>
      <Text style={s.hint}>
        Set your server URL above, then open Sync to pull your accounts and entries.
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg, padding: 20 },
  label: { color: t.textSecondary, fontSize: 13, marginBottom: 8 },
  input: {
    backgroundColor: t.surface,
    color: t.text,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 15,
    fontFamily: t.monoFont,
    borderWidth: 1,
    borderColor: t.border,
  },
  row: { flexDirection: 'row', gap: 8, marginTop: 12 },
  btn: {
    backgroundColor: t.buttonBg,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  btnText: { color: t.buttonText, fontWeight: '500', fontSize: 14 },
  btnSecondary: {
    backgroundColor: t.raised,
    borderWidth: 1,
    borderColor: t.border,
  },
  btnTextSecondary: { color: t.text, fontWeight: '500', fontSize: 14 },
  hint: { color: t.textMuted, fontSize: 13, marginTop: 4, lineHeight: 20 },
});
