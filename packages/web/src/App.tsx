import { Routes, Route, NavLink } from 'react-router-dom';
import { ThemeProvider, useTheme } from './lib/theme';
import { CurrencyProvider } from './lib/currency';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Accounts from './pages/Accounts';
import Reconcile from './pages/Reconcile';
import Budgets from './pages/Budgets';
import Recurring from './pages/Recurring';
import Goals from './pages/Goals';
import Payees from './pages/Payees';
import Import from './pages/Import';
import Categories from './pages/Categories';
import Labels from './pages/Labels';
import Settings from './pages/Settings';
import type { ThemeName } from '@dompet/shared';
import { themes } from '@dompet/shared';
import { LayoutDashboard, ArrowLeftRight, Wallet, Scale, PiggyBank, Settings as SettingsIcon, Repeat, Tag, Bookmark, Target, Users, Upload } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/accounts', label: 'Accounts', icon: Wallet },
  { to: '/categories', label: 'Categories', icon: Tag },
  { to: '/labels', label: 'Labels', icon: Bookmark },
  { to: '/payees', label: 'Payees', icon: Users },
  { to: '/budgets', label: 'Budgets', icon: PiggyBank },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/reconcile', label: 'Reconcile', icon: Scale },
  { to: '/import', label: 'Import', icon: Upload },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

function Shell() {
  const { theme } = useTheme();
  return (
    <div className="flex h-screen" style={{ background: theme.bg, color: theme.text }}>
      <nav className="w-56 flex flex-col p-4 gap-1 shrink-0" style={{ background: theme.surface, borderRight: `1px solid ${theme.border}` }}>
        <h1 className="text-xl font-bold mb-6 px-3" style={{ color: theme.primary }}>
          <Wallet size={20} className="inline mr-2" />Dompet
        </h1>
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
            <span><item.icon size={18} /></span>
            {item.label}
          </NavLink>
        ))}
      </nav>
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/labels" element={<Labels />} />
          <Route path="/payees" element={<Payees />} />
          <Route path="/budgets" element={<Budgets />} />
          <Route path="/recurring" element={<Recurring />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/reconcile" element={<Reconcile />} />
          <Route path="/import" element={<Import />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <CurrencyProvider>
        <Shell />
      </CurrencyProvider>
    </ThemeProvider>
  );
}
