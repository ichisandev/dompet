import { useState } from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { ThemeProvider, useTheme } from './lib/theme';
import { CurrencyProvider } from './lib/currency';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Calendar from './pages/Calendar';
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
import { LayoutDashboard, ArrowLeftRight, Wallet, Scale, PiggyBank, Settings as SettingsIcon, Repeat, Tag, Bookmark, Target, Users, Upload, ChevronDown, ChevronRight, CalendarDays } from 'lucide-react';

const navGroups = [
  { items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/accounts', label: 'Accounts', icon: Wallet },
  ]},
  { label: 'Planning', items: [
    { to: '/budgets', label: 'Budgets', icon: PiggyBank },
    { to: '/goals', label: 'Goals', icon: Target },
    { to: '/recurring', label: 'Recurring', icon: Repeat },
  ]},
  { label: 'Manage', items: [
    { to: '/categories', label: 'Categories', icon: Tag },
    { to: '/labels', label: 'Labels', icon: Bookmark },
    { to: '/payees', label: 'Payees', icon: Users },
  ]},
  { label: 'Tools', items: [
    { to: '/reconcile', label: 'Reconcile', icon: Scale },
    { to: '/import', label: 'Import', icon: Upload },
    { to: '/settings', label: 'Settings', icon: SettingsIcon },
  ]},
];

function Shell() {
  const { theme } = useTheme();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const toggle = (label: string) => setCollapsed(c => ({ ...c, [label]: !c[label] }));

  // Auto-expand group containing active route
  const activeGroup = navGroups.find(g => g.items.some(i => i.to === location.pathname));

  return (
    <div className="flex h-screen" style={{ background: theme.bg, color: theme.text }}>
      <nav className="w-52 flex flex-col p-3 gap-0.5 shrink-0 overflow-y-auto" style={{ background: theme.surface, borderRight: `1px solid ${theme.border}` }}>
        <h1 className="text-lg font-bold mb-4 px-3" style={{ color: theme.primary }}>
          <Wallet size={18} className="inline mr-2" />Dompet
        </h1>
        {navGroups.map((group, gi) => {
          const isCollapsed = group.label ? (collapsed[group.label] ?? false) : false;
          const isActive = group === activeGroup;
          return (
            <div key={gi}>
              {group.label && (
                <button onClick={() => toggle(group.label!)}
                  className="flex items-center gap-1 w-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider mt-3 mb-0.5"
                  style={{ color: theme.textFaint }}>
                  {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                  {group.label}
                </button>
              )}
              {!isCollapsed && group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                  style={({ isActive }) => ({
                    background: isActive ? theme.primary : 'transparent',
                    color: isActive ? theme.bg : theme.textMuted,
                  })}
                >
                  <item.icon size={16} />
                  {item.label}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>
      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/transactions" element={<Transactions />} />
          <Route path="/calendar" element={<Calendar />} />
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
