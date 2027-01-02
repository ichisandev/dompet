import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { parsePositiveAmount } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { PageHeader } from '../components/ui';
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
  useEffect(() => {
    reload();
    api.getCategories().then(setCategories);
    api.getBudgetSuggestions().then(setSuggestions).catch(() => {});
  }, []);

  const toggleCat = (id: string) => {
    setSelectedCats((s) => (s.includes(id) ? s.filter((c) => c !== id) : [...s, id]));
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parsePositiveAmount(amount);
    if (!name.trim() || parsedAmount === null || !selectedCats.length) return;
    await api.setBudget({
      name: name.trim(),
      amount: parsedAmount,
      threshold: parseInt(threshold) || 80,
      categoryIds: selectedCats,
    });
    setName('');
    setAmount('');
    setThreshold('80');
    setSelectedCats([]);
    reload();
  };

  const remove = async (id: string) => {
    await api.deleteBudget(id);
    reload();
  };

  const daysInMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    0
  ).getDate();
  const currentDay = new Date().getDate();
  const expectedPacing = Math.round((currentDay / daysInMonth) * 100);

  const totalBudgeted = budgets.reduce((acc, b) => acc + b.amount, 0);
  const totalSpent = budgets.reduce((acc, b) => acc + b.spent, 0);
  const totalPct = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Budgets"
        subtitle={`Day ${currentDay} of ${daysInMonth} · expected pace ${expectedPacing}%`}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="ui-card flex flex-col justify-between gap-2">
          <span className="text-[13px]" style={{ color: theme.textMuted }}>
            Budgeted
          </span>
          <p className="text-[28px] leading-none font-medium num" style={{ color: theme.text }}>
            {fmt(totalBudgeted)}
          </p>
          <span className="text-xs num" style={{ color: theme.textFaint }}>
            {budgets.length} budget{budgets.length === 1 ? '' : 's'} active
          </span>
        </div>
        <div className="ui-card flex flex-col justify-between gap-2">
          <span className="text-[13px]" style={{ color: theme.textMuted }}>
            Spent this cycle
          </span>
          <p
            className="text-[28px] leading-none font-medium num"
            style={{ color: totalSpent > totalBudgeted ? theme.negative : theme.text }}
          >
            {fmt(totalSpent)}
          </p>
          <span className="text-xs num" style={{ color: theme.textFaint }}>
            {totalPct}% of budgeted limit
          </span>
        </div>
      </div>

      {budgets.length === 0 && (
        <p className="text-sm" style={{ color: theme.textFaint }}>
          No budgets set yet
        </p>
      )}

      {budgets.length > 0 && (
        <div className="space-y-3">
          {budgets.map((b) => {
            const pct = Math.min(b.percent, 100);
            const over = b.percent >= 100;
            const warn = b.percent >= b.threshold && !over;
            const overPacing = b.percent > expectedPacing + 15;
            const barColor = over ? theme.negative : warn ? theme.primary : theme.positive;
            return (
              <div key={b.id} className="ui-card space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[15px] font-medium truncate" style={{ color: theme.text }}>
                      {b.name}
                    </p>
                    <p className="text-xs mt-0.5 truncate" style={{ color: theme.textFaint }}>
                      {b.categoryNames.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[18px] font-medium num" style={{ color: barColor }}>
                      {b.percent}%
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(b.id)}
                      className="ui-icon-btn"
                      aria-label={`Delete ${b.name}`}
                    >
                      <Trash2 size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <div className="ui-progress-track">
                  <div
                    className="ui-progress-fill"
                    style={{
                      transform: `scaleX(${pct / 100})`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs num">
                  <span style={{ color: theme.textMuted }}>
                    {fmt(b.spent)} / {fmt(b.amount)}
                    {b.threshold < 100 && (
                      <span style={{ color: theme.textFaint }}> · alert at {b.threshold}%</span>
                    )}
                  </span>
                  <span style={{ color: overPacing ? theme.negative : theme.textFaint }}>
                    Day {currentDay} of {daysInMonth} · {overPacing ? 'Over pace' : 'On pace'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={add} className="ui-card space-y-4">
        <p className="text-[15px] font-medium" style={{ color: theme.text }}>
          Add budget
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Budget name"
            className="ui-input flex-1 min-w-[180px]"
          />
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Limit"
            className="ui-input num w-40"
          />
          <input
            type="number"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder="Alert %"
            className="ui-input num w-24"
          />
        </div>
        <div className="space-y-2">
          <p className="text-xs" style={{ color: theme.textFaint }}>
            Categories to track
          </p>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => {
              const active = selectedCats.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCat(c.id)}
                  className="h-7 px-2.5 rounded-[6px] text-xs cursor-pointer transition-colors"
                  style={{
                    background: active ? theme.buttonBg : theme.surfaceHover,
                    color: active ? theme.buttonText : theme.textMuted,
                    border: `1px solid ${active ? 'transparent' : theme.border}`,
                    fontWeight: active ? 500 : 400,
                  }}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>
        <button type="submit" className="ui-btn ui-btn-primary">
          <Plus size={16} strokeWidth={1.5} />
          <span>Add budget</span>
        </button>
      </form>

      {suggestions.length > 0 && (
        <div className="ui-card space-y-3">
          <div className="flex items-baseline justify-between">
            <p className="text-[15px] font-medium" style={{ color: theme.text }}>
              Suggested budgets
            </p>
            <span className="text-xs" style={{ color: theme.textFaint }}>
              Based on 3-month average
            </span>
          </div>
          <div>
            {suggestions.slice(0, 10).map((s, idx) => (
              <div
                key={s.categoryId}
                className="flex items-center justify-between py-2.5 text-sm"
                style={{
                  borderBottom:
                    idx < Math.min(suggestions.length, 10) - 1
                      ? `1px solid ${theme.border}`
                      : 'none',
                }}
              >
                <span style={{ color: theme.text }}>{s.category}</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs num" style={{ color: theme.textFaint }}>
                    avg {fmt(s.monthlyAvg)}/mo
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setName(s.category);
                      setAmount(String(s.suggested));
                      setSelectedCats([s.categoryId]);
                    }}
                    className="ui-btn ui-btn-sm ui-btn-secondary num"
                  >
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
