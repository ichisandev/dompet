import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { parseNonZeroAmount, parsePositiveAmount } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { PageHeader } from '../components/ui';
import { Trash2, Plus } from 'lucide-react';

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
  useEffect(() => {
    reload();
  }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = parsePositiveAmount(target);
    if (!name.trim() || targetAmount === null) return;
    await api.createGoal({
      name: name.trim(),
      targetAmount,
      deadline: deadline || undefined,
    });
    setName('');
    setTarget('');
    setDeadline('');
    setShowForm(false);
    reload();
  };

  const contribute = async (id: string) => {
    const amt = parseNonZeroAmount(contributeAmount);
    if (amt === null) return;
    await api.contributeGoal(id, amt);
    setContributeId(null);
    setContributeAmount('');
    reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Savings goals"
        subtitle={`${goals.length} active goal${goals.length === 1 ? '' : 's'}`}
        actions={
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="ui-btn ui-btn-primary"
          >
            <Plus size={16} strokeWidth={1.5} />
            <span>Add goal</span>
          </button>
        }
      />

      {showForm && (
        <form onSubmit={add} className="ui-card flex flex-wrap gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Goal name"
            className="ui-input flex-1 min-w-[180px]"
          />
          <input
            type="number"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Target amount"
            className="ui-input num w-44"
          />
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="ui-input num"
          />
          <button type="submit" className="ui-btn ui-btn-primary">
            Create
          </button>
        </form>
      )}

      {goals.length === 0 && (
        <p className="text-sm" style={{ color: theme.textFaint }}>
          No savings goals yet
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.map((g) => {
          const pct = Math.min(g.percent, 100);
          const color = pct >= 100 ? theme.positive : theme.primary;
          return (
            <div key={g.id} className="ui-card space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[15px] font-medium truncate" style={{ color: theme.text }}>
                  {g.name}
                </span>
                <button
                  type="button"
                  onClick={() => api.deleteGoal(g.id).then(reload)}
                  className="ui-icon-btn"
                  aria-label={`Delete ${g.name}`}
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </button>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-[28px] leading-none font-medium num" style={{ color }}>
                  {fmt(g.savedAmount)}
                </span>
                <span className="text-sm num" style={{ color: theme.textFaint }}>
                  / {fmt(g.targetAmount)}
                </span>
              </div>

              <div className="space-y-2">
                <div className="ui-progress-track">
                  <div
                    className="ui-progress-fill"
                    style={{
                      transform: `scaleX(${pct / 100})`,
                      backgroundColor: color,
                    }}
                  />
                </div>
                <div
                  className="flex items-center justify-between text-xs num"
                  style={{ color: theme.textMuted }}
                >
                  <span>{g.percent}% funded</span>
                  {g.daysLeft !== null && (
                    <span style={{ color: theme.textFaint }}>{g.daysLeft} days left</span>
                  )}
                </div>
              </div>

              {contributeId === g.id ? (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={contributeAmount}
                    onChange={(e) => setContributeAmount(e.target.value)}
                    placeholder="Amount"
                    className="ui-input num flex-1"
                    autoFocus
                    onKeyDown={(e) => e.key === 'Enter' && contribute(g.id)}
                  />
                  <button
                    type="button"
                    onClick={() => contribute(g.id)}
                    className="ui-btn ui-btn-primary"
                  >
                    Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setContributeId(null)}
                    className="ui-btn ui-btn-secondary"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setContributeId(g.id)}
                  className="ui-btn ui-btn-secondary w-full"
                >
                  <Plus size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
                  <span>Contribute</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
