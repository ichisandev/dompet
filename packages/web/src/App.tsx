import { Routes, Route, NavLink } from 'react-router-dom';
import { ThemeProvider, useTheme } from './lib/theme';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Accounts from './pages/Accounts';
import Reconcile from './pages/Reconcile';
import Settings from './pages/Settings';
import type { ThemeName } from '@dompet/shared';
import { themes } from '@dompet/shared';

const navItems = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/transactions', label: 'Transactions', icon: '💸' },
  { to: '/accounts', label: 'Accounts', icon: '🏦' },
  { to: '/reconcile', label: 'Reconcile', icon: '⚖️' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

function Shell() {
  const { theme } = useTheme();
  return (
    <div className="flex h-screen" style={{ background: theme.bg, color: theme.text }}>
      <nav className="w-56 flex flex-col p-4 gap-1 shrink-0" style={{ background: theme.surface, borderRight: `1px solid ${theme.border}` }}>
        <h1 className="text-xl font-bold mb-6 px-3" style={{ color: theme.primary }}>💰 Dompet</h1>
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors"
            style={({ isActive }) => ({
              background: isActive ? theme.primary : 'transparent',
              color: isActive ? theme.bg : theme.textMuted,
            })}
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/reconcile" element={<Reconcile />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  );
}
