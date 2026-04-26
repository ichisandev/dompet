import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { formatDate } from '../lib/utils';

export default function Payees() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [payees, setPayees] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => { api.getPayees().then(setPayees); }, []);

  const selectPayee = async (name: string) => {
    setSelected(selected === name ? null : name);
    if (selected !== name) {
      api.getPayeeTransactions(name).then(setTransactions);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Payees</h2>

      {payees.length === 0 && <p style={{ color: theme.textFaint }}>No payees yet. Add a payee field when creating transactions.</p>}

      <div className="space-y-1">
        {payees.map(p => (
          <div key={p.name}>
            <div className="flex items-center justify-between p-3 rounded-lg cursor-pointer"
              onClick={() => selectPayee(p.name)}
              style={{ background: selected === p.name ? theme.surfaceHover : 'transparent' }}>
              <div>
                <span className="font-medium">{p.name}</span>
                <span className="text-xs ml-2" style={{ color: theme.textFaint }}>{p.count} transactions</span>
              </div>
              <span className="font-semibold" style={{ color: p.total >= 0 ? theme.positive : theme.negative }}>{fmt(p.total)}</span>
            </div>
            {selected === p.name && (
              <div className="ml-4 mb-2 space-y-1">
                {transactions.map(t => (
                  <div key={t.id} className="flex items-center justify-between py-1 px-3 text-sm" style={{ borderLeft: `2px solid ${theme.border}` }}>
                    <div>
                      <span style={{ color: theme.textMuted }}>{formatDate(t.date)}</span>
                      <span className="ml-2">{t.note || t.category?.name}</span>
                    </div>
                    <span style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}>{fmt(t.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
