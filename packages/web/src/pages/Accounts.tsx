import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatRupiah } from '../lib/utils';

export default function Accounts() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [name, setName] = useState('');

  useEffect(() => { api.getBalances().then(setAccounts); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.createAccount({ name: name.trim() });
    setName('');
    api.getBalances().then(setAccounts);
  };

  const total = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Accounts</h2>

      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
        <p className="text-gray-400 text-sm">Total Balance</p>
        <p className={`text-3xl font-bold ${total >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(total)}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((a) => (
          <div key={a.id} className="bg-gray-900 rounded-xl p-5 border border-gray-800">
            <p className="text-gray-400 text-sm">{a.name}</p>
            <p className={`text-2xl font-bold mt-1 ${a.balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(a.balance)}</p>
            <p className="text-xs text-gray-600 mt-2">{a.currency}</p>
          </div>
        ))}
      </div>

      <form onSubmit={add} className="flex gap-2">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="New account name..." className="bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700 flex-1" />
        <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm">Add Account</button>
      </form>
    </div>
  );
}
