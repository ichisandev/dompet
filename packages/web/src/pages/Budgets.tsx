import { useEffect, useState } from 'react';
import { api } from '../lib/api';

import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { Trash2, Plus } from 'lucide-react';

export default function Budgets() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [budgets, setBudgets] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [threshold, setThreshold] = useState('80');
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);

  const reload = () => api.getBudgets().then(setBudgets);
  useEffect(() => { reload(); api.getCategories().then(setCategories); api.getBudgetSuggestions().then(setSuggestions).catch(() => {}); }, []);

  const toggleCat = (id: string) => {
    setSelectedCats((s) => s.includes(id) ? s.filter((c) => c !== id) : [...s, id]);
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !amount || !selectedCats.length) return;
    await api.setBudget({ name: name.trim(), amount: parseFloat(amount), threshold: parseInt(threshold) || 80, categoryIds: selectedCats });
    setName(''); setAmount(''); setThreshold('80'); setSelectedCats([]);
    reload();
  };

  const remove = async (id: string) => {
    await api.deleteBudget(id);
    reload();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Budgets</h2>

      {budgets.length === 0 && <p style={{ color: theme.textFaint }}>No budgets set. Add one below.</p>}

      <div className="space-y-3">
        {budgets.map((b) => {
          const pct = Math.min(b.percent, 100);
          const over = b.percent >= 100;
          const warn = b.percent >= b.threshold && !over;
          const barColor = over ? theme.negative : warn ? '#f6c177' : theme.positive;
          return (
            <div key={b.id} className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
              <div className="flex items-center justify-between mb-1">
                <div>
                  <p className="font-semibold">{b.name}</p>
                  <p className="text-xs" style={{ color: theme.textFaint }}>{b.categoryNames.join(', ')}</p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-lg font-bold" style={{ color: barColor }}>{b.percent}%</p>
                  <button onClick={() => remove(b.id)} style={{ color: theme.textFaint }}><Trash2 size={14} /></button>
                </div>
              </div>
              <p className="text-xs mb-2" style={{ color: theme.textMuted }}>
                {fmt(b.spent)} / {fmt(b.amount)}
                {b.threshold < 100 && <span style={{ color: theme.textFaint }}> · alert at {b.threshold}%</span>}
              </p>
              <div className="w-full rounded-full h-2" style={{ background: theme.surfaceHover }}>
                <div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, background: barColor }} />
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={add} className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <p className="font-semibold text-sm" style={{ color: theme.textMuted }}>Add Budget</p>
        <div className="flex gap-2">
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Budget name..."
            style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, flex: 1 }} />
          <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Limit (Rp)"
            style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: 140 }} />
          <input type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="%"
            style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: 70 }} />
        </div>
        <div>
          <p className="text-xs mb-1" style={{ color: theme.textFaint }}>Categories to track:</p>
          <div className="flex flex-wrap gap-1">
            {categories.map((c) => (
              <button key={c.id} type="button" onClick={() => toggleCat(c.id)} className="px-2 py-1 rounded text-xs"
                style={{ background: selectedCats.includes(c.id) ? theme.primary : theme.surfaceHover, color: selectedCats.includes(c.id) ? theme.bg : theme.textMuted }}>
                {c.name}
              </button>
            ))}
          </div>
        </div>
        <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-1" style={{ background: theme.primary, color: theme.bg }}>
          <Plus size={14} /> Add Budget
        </button>
      </form>

      {suggestions.length > 0 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p className="font-semibold text-sm mb-2" style={{ color: theme.textMuted }}>Suggested Budgets (based on 3-month average)</p>
          <div className="space-y-1">
            {suggestions.slice(0, 10).map((s) => (
              <div key={s.categoryId} className="flex items-center justify-between text-sm py-1">
                <span>{s.category}</span>
                <div className="flex items-center gap-2">
                  <span style={{ color: theme.textFaint }}>avg {fmt(s.monthlyAvg)}/mo</span>
                  <button onClick={() => { setName(s.category); setAmount(String(s.suggested)); setSelectedCats([s.categoryId]); }}
                    className="text-xs px-2 py-0.5 rounded" style={{ background: theme.primary, color: theme.bg }}>
                    Use {fmt(s.suggested)}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
