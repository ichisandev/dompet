const BASE = localStorage.getItem('dompet-api-url') ? `${localStorage.getItem('dompet-api-url')}/api` : '/api';
const TOKEN = localStorage.getItem('dompet-auth-token') || '';

async function request<T>(path: string, opts?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (TOKEN) headers['Authorization'] = `Bearer ${TOKEN}`;
  const res = await fetch(`${BASE}${path}`, { headers, ...opts });
  if (res.status === 401) {
    const t = prompt('Auth token required:');
    if (t) { localStorage.setItem('dompet-auth-token', t); location.reload(); }
    throw new Error('Unauthorized');
  }
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const api = {
  // Accounts
  getAccounts: () => request<any[]>('/accounts'),
  createAccount: (data: any) => request<any>('/accounts', { method: 'POST', body: JSON.stringify(data) }),
  updateAccount: (id: string, data: any) => request<any>(`/accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAccount: (id: string) => request<any>(`/accounts/${id}`, { method: 'DELETE' }),
  reorderAccounts: (ids: string[]) => request<any>('/accounts/reorder', { method: 'PUT', body: JSON.stringify({ ids }) }),

  // Categories
  getCategories: () => request<any[]>('/categories'),
  createCategory: (data: any) => request<any>('/categories', { method: 'POST', body: JSON.stringify(data) }),
  updateCategory: (id: string, data: any) => request<any>(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCategory: (id: string) => request<any>(`/categories/${id}`, { method: 'DELETE' }),
  mergeCategory: (id: string, targetId: string) => request<any>(`/categories/${id}/merge/${targetId}`, { method: 'POST' }),

  // Labels
  getLabels: () => request<any[]>('/labels'),
  createLabel: (data: any) => request<any>('/labels', { method: 'POST', body: JSON.stringify(data) }),
  updateLabel: (id: string, data: any) => request<any>(`/labels/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteLabel: (id: string) => request<any>(`/labels/${id}`, { method: 'DELETE' }),

  // Transactions
  getTransactions: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<{ data: any[]; total: number; page: number; totalPages: number }>(`/transactions${qs}`);
  },
  createTransaction: (data: any) => request<any>('/transactions', { method: 'POST', body: JSON.stringify(data) }),
  updateTransaction: (id: string, data: any) => request<any>(`/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTransaction: (id: string) => request<any>(`/transactions/${id}`, { method: 'DELETE' }),
  bulkTransactions: (data: { ids: string[]; action: string; categoryId?: string }) =>
    request<any>('/transactions/bulk', { method: 'POST', body: JSON.stringify(data) }),
  getTrash: () => request<any[]>('/transactions/trash'),
  restoreTransaction: (id: string) => request<any>(`/transactions/${id}/restore`, { method: 'PATCH' }),

  // Dashboard
  getBalances: () => request<any[]>('/dashboard/balances'),
  getExpenseStructure: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any[]>(`/dashboard/expense-structure${qs}`);
  },
  getCashflow: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<any[]>(`/dashboard/cashflow${qs}`);
  },
  getRecent: (limit = 10) => request<any[]>(`/dashboard/recent?limit=${limit}`),
  getDashboardAll: () => request<any>('/dashboard/all'),
  getNetworth: () => request<any[]>('/dashboard/networth'),
  getTrends: () => request<any[]>('/dashboard/trends'),
  getSavingsRate: () => request<any[]>('/dashboard/savings-rate'),
  getDailySpending: () => request<any[]>('/dashboard/daily-spending'),
  getSummary: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return request<{ income: number; expenses: number; net: number }>(`/dashboard/summary${qs}`);
  },

  // Reconciliation
  getReconciliations: () => request<any[]>('/reconcile'),

  // Budgets
  getBudgets: () => request<any[]>('/budgets'),
  getBudgetSuggestions: () => request<any[]>('/budgets/suggestions'),
  setBudget: (data: { name: string; amount: number; threshold?: number; categoryIds: string[] }) =>
    request<any>('/budgets', { method: 'POST', body: JSON.stringify(data) }),
  deleteBudget: (id: string) => request<any>(`/budgets/${id}`, { method: 'DELETE' }),
  reconcile: (data: { accountId: string; actualBalance: number }) =>
    request<any>('/reconcile', { method: 'POST', body: JSON.stringify(data) }),

  // Settings
  getTheme: () => request<{ theme: string }>('/settings/theme'),
  setTheme: (theme: string) => request<any>('/settings/theme', { method: 'PUT', body: JSON.stringify({ theme }) }),
  getCycleStartDay: () => request<{ cycleStartDay: number }>('/settings/cycle-start-day'),
  setCycleStartDay: (cycleStartDay: number) => request<{ cycleStartDay: number }>('/settings/cycle-start-day', { method: 'PUT', body: JSON.stringify({ cycleStartDay }) }),
  getCurrency: () => request<{ currency: string; locale: string }>('/settings/currency'),
  setCurrency: (data: { currency: string; locale: string }) => request<any>('/settings/currency', { method: 'PUT', body: JSON.stringify(data) }),
  getDashboardWidgets: () => request<{ widgets: string[] }>('/settings/dashboard-widgets'),
  setDashboardWidgets: (widgets: string[]) => request<any>('/settings/dashboard-widgets', { method: 'PUT', body: JSON.stringify({ widgets }) }),

  // Recurring
  getRecurring: () => request<any[]>('/recurring'),
  createRecurring: (data: any) => request<any>('/recurring', { method: 'POST', body: JSON.stringify(data) }),
  updateRecurring: (id: string, data: any) => request<any>(`/recurring/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRecurring: (id: string) => request<any>(`/recurring/${id}`, { method: 'DELETE' }),
  toggleRecurring: (id: string) => request<any>(`/recurring/${id}/toggle`, { method: 'PATCH' }),
  processRecurring: () => request<any>('/recurring/process', { method: 'POST' }),

  // Transfers
  createTransfer: (data: { fromAccountId: string; toAccountId: string; amount: number; note?: string; date?: string }) =>
    request<any>('/transfers', { method: 'POST', body: JSON.stringify(data) }),

  // Split transaction
  createSplit: (data: { accountId: string; date: string; note: string; type: string; splits: { categoryId: string; amount: number }[] }) =>
    request<any>('/transactions/split', { method: 'POST', body: JSON.stringify(data) }),

  // Goals
  getGoals: () => request<any[]>('/goals'),
  createGoal: (data: any) => request<any>('/goals', { method: 'POST', body: JSON.stringify(data) }),
  updateGoal: (id: string, data: any) => request<any>(`/goals/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  contributeGoal: (id: string, amount: number) => request<any>(`/goals/${id}/contribute`, { method: 'POST', body: JSON.stringify({ amount }) }),
  deleteGoal: (id: string) => request<any>(`/goals/${id}`, { method: 'DELETE' }),

  // Payees
  getPayees: () => request<any[]>('/payees'),
  getPayeeTransactions: (name: string) => request<any[]>(`/payees/${encodeURIComponent(name)}/transactions`),

  // Import
  importTransactions: (data: { rows: string[][]; mapping: Record<string, number> }) =>
    request<{ imported: number; total: number }>('/import', { method: 'POST', body: JSON.stringify(data) }),

  // OCR
  scanHistory: async (file: File) => {
    const form = new FormData();
    form.append('image', file);
    const headers: Record<string, string> = {};
    if (TOKEN) headers['Authorization'] = `Bearer ${TOKEN}`;
    const res = await fetch(`${BASE}/ocr/scan-history`, { method: 'POST', headers, body: form });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<{ transactions: any[]; rawText?: string; method: string }>;
  },
  scanReceipt: async (file: File) => {
    const form = new FormData();
    form.append('image', file);
    const headers: Record<string, string> = {};
    if (TOKEN) headers['Authorization'] = `Bearer ${TOKEN}`;
    const res = await fetch(`${BASE}/ocr/scan-receipt`, { method: 'POST', headers, body: form });
    if (!res.ok) throw new Error(await res.text());
    return res.json() as Promise<{ transaction: any; rawText?: string; method: string }>;
  },

  // LLM settings
  getLlmConfig: () => request<{ url: string; model: string; hasKey: boolean }>('/settings/llm'),
  setLlmConfig: (data: { url?: string; apiKey?: string; model?: string }) =>
    request<any>('/settings/llm', { method: 'PUT', body: JSON.stringify(data) }),
};
