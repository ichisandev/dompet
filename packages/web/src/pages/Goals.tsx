import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { Trash2, Plus, PiggyBank } from 'lucide-react';

export default function Goals() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [goals, setGoals] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [contributeId, setContributeId] = useState<string | null>(null);
  const [contributeAmount, setContributeAmount] = useState('');

  const reload = () => api.getGoals().then(setGoals);
  useEffect(() => { reload(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !target) return;
    await api.createGoal({ name: name.trim(), targetAmount: parseFloat(target), deadline: deadline || undefined });
    setName(''); setTarget(''); setDeadline(''); setShowForm(false); reload();
  };

  const contribute = async (id: string) => {
    const amt = parseFloat(contributeAmount);
    if (!amt) return;
    await api.contributeGoal(id, amt);
    setContributeId(null); setContributeAmount(''); reload();
  };

  const inp = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Savings Goals</h2>
        <button onClick={() => setShowForm(!showForm)} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1" style={{ background: theme.primary, color: theme.bg }}>
          <Plus size={14} /> Add Goal
        </button>
      </div>

      {showForm && (
        <form onSubmit={add} className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <div className="flex gap-2">
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Goal name..." style={{ ...inp, flex: 1 }} />
            <input type="number" value={target} onChange={e => setTarget(e.target.value)} placeholder="Target amount" style={{ ...inp, width: 160 }} />
            <input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} style={inp} />
            <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Create</button>
          </div>
        </form>
      )}

      {goals.length === 0 && <p style={{ color: theme.textFaint }}>No savings goals yet.</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.map(g => {
          const pct = Math.min(g.percent, 100);
          const color = pct >= 100 ? theme.positive : theme.primary;
          return (
            <div key={g.id} className="rounded-xl p-5" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <PiggyBank size={18} style={{ color }} />
                  <span className="font-semibold">{g.name}</span>
                </div>
                <button onClick={() => api.deleteGoal(g.id).then(reload)} style={{ color: theme.textFaint }}><Trash2 size={14} /></button>
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-2xl font-bold" style={{ color }}>{fmt(g.savedAmount)}</span>
                <span style={{ color: theme.textFaint }}>/ {fmt(g.targetAmount)}</span>
              </div>
              <div className="w-full rounded-full h-3 mb-2" style={{ background: theme.surfaceHover }}>
                <div className="h-3 rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
              </div>
              <div className="flex items-center justify-between text-xs" style={{ color: theme.textMuted }}>
                <span>{g.percent}%</span>
                {g.daysLeft !== null && <span>{g.daysLeft} days left</span>}
              </div>
              {contributeId === g.id ? (
                <div className="flex gap-2 mt-3">
                  <input type="number" value={contributeAmount} onChange={e => setContributeAmount(e.target.value)} placeholder="Amount"
                    style={{ ...inp, flex: 1 }} autoFocus onKeyDown={e => e.key === 'Enter' && contribute(g.id)} />
                  <button onClick={() => contribute(g.id)} className="px-3 py-1 rounded text-sm" style={{ background: theme.positive, color: theme.bg }}>Add</button>
                  <button onClick={() => setContributeId(null)} className="px-3 py-1 rounded text-sm" style={{ background: theme.surfaceHover, color: theme.textMuted }}>Cancel</button>
                </div>
              ) : (
                <button onClick={() => setContributeId(g.id)} className="mt-3 px-3 py-1 rounded text-sm w-full" style={{ background: theme.surfaceHover, color: theme.textMuted }}>
                  + Contribute
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
