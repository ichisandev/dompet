import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/utils';
import { useTheme } from '../lib/theme';

export default function Accounts() {
  const { theme } = useTheme();
  const [accounts, setAccounts] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [color, setColor] = useState(theme.accent[0]);

  useEffect(() => { api.getBalances().then(setAccounts); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createAccount({ name: name.trim(), color });
    setName('');
    api.getBalances().then(setAccounts);
  };

  const total = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Accounts</h2>

      <div className="rounded-xl p-6" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <p className="text-sm" style={{ color: theme.textMuted }}>Total Balance</p>
        <p className="text-3xl font-bold" style={{ color: total >= 0 ? theme.positive : theme.negative }}>{formatRupiah(total)}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((a) => (
          <div key={a.id} className="rounded-xl p-5" style={{ background: theme.surface, border: `1px solid ${theme.border}`, borderLeft: `4px solid ${a.color || theme.primary}` }}>
            <p className="text-sm" style={{ color: a.color || theme.textMuted }}>{a.name}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: a.balance >= 0 ? theme.positive : theme.negative }}>{formatRupiah(a.balance)}</p>
            <p className="text-xs mt-2" style={{ color: theme.textFaint }}>{a.currency}</p>
          </div>
        ))}
      </div>

      <form onSubmit={add} className="flex gap-2 items-end">
        <div className="flex-1">
          <label className="text-xs block mb-1" style={{ color: theme.textMuted }}>Account name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="New account..." style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: '100%' }} />
        </div>
        <div>
          <label className="text-xs block mb-1" style={{ color: theme.textMuted }}>Color</label>
          <div className="flex gap-1">
            {theme.accent.slice(0, 6).map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} className="w-7 h-7 rounded-full" style={{ background: c, border: color === c ? `2px solid ${theme.text}` : '2px solid transparent' }} />
            ))}
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Add</button>
      </form>
    </div>
  );
}
