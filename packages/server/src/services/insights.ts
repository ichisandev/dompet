import { prisma } from '../db';
import { resolve } from 'path';
import { readFileSync } from 'fs';

const SETTINGS_PATH = resolve(__dirname, '../../settings.json');

function getLlmConfig(): { url: string; apiKey: string; model: string } | null {
  try {
    const s = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    if (s.llmUrl && s.llmApiKey) return { url: s.llmUrl, apiKey: s.llmApiKey, model: s.llmModel || 'gemini-2.5-flash' };
  } catch {}
  return null;
}

export async function generateWeeklyInsights() {
  const now = new Date();
  const weekStart = new Date(now.getTime() - 7 * 86400_000);
  const prevWeekStart = new Date(now.getTime() - 14 * 86400_000);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 86400_000);

  const baseWhere = { deletedAt: null, type: 'Expenses', transfer: false };

  const [thisWeek, lastWeek, last90] = await Promise.all([
    prisma.transaction.findMany({ where: { ...baseWhere, date: { gte: weekStart, lte: now } }, include: { category: true } }),
    prisma.transaction.findMany({ where: { ...baseWhere, date: { gte: prevWeekStart, lt: weekStart } }, include: { category: true } }),
    prisma.transaction.findMany({ where: { ...baseWhere, date: { gte: ninetyDaysAgo, lte: now } }, include: { category: true } }),
  ]);

  const totalThisWeek = thisWeek.reduce((s, t) => s + t.amount, 0);
  const totalLastWeek = lastWeek.reduce((s, t) => s + t.amount, 0);

  // Top 3 categories
  const catMap: Record<string, { name: string; total: number }> = {};
  for (const t of thisWeek) {
    const c = catMap[t.categoryId] ||= { name: t.category.name, total: 0 };
    c.total += t.amount;
  }
  const topCategories = Object.values(catMap).sort((a, b) => b.total - a.total).slice(0, 3);

  // Top 3 payees
  const payeeMap: Record<string, number> = {};
  for (const t of thisWeek) if (t.payee) payeeMap[t.payee] = (payeeMap[t.payee] || 0) + t.amount;
  const topPayees = Object.entries(payeeMap).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, total]) => ({ name, total }));

  // Anomalies: transactions > 2 std dev from category mean (last 90 days)
  const catStats: Record<string, number[]> = {};
  for (const t of last90) (catStats[t.categoryId] ||= []).push(t.amount);

  const anomalies: { date: string; amount: number; category: string; payee: string; note: string }[] = [];
  for (const t of thisWeek) {
    const amounts = catStats[t.categoryId];
    if (!amounts || amounts.length < 3) continue;
    const mean = amounts.reduce((s, v) => s + v, 0) / amounts.length;
    const std = Math.sqrt(amounts.reduce((s, v) => s + (v - mean) ** 2, 0) / amounts.length);
    if (std > 0 && t.amount > mean + 2 * std) {
      anomalies.push({ date: t.date.toISOString().slice(0, 10), amount: t.amount, category: t.category.name, payee: t.payee, note: t.note });
    }
  }

  const stats = { totalThisWeek, totalLastWeek, topCategories, topPayees };

  // LLM narrative
  const llm = getLlmConfig();
  let narrative = '';
  if (llm) {
    const weekEnd = now.toISOString().slice(5, 10).replace('-', '/');
    const weekBegin = weekStart.toISOString().slice(5, 10).replace('-', '/');
    const prompt = `You are a financial advisor. Given this weekly summary, provide a brief 3-4 sentence insight in friendly Indonesian (Bahasa).

This week (${weekBegin}-${weekEnd}): Rp ${Math.round(totalThisWeek).toLocaleString()} total spent
Last week: Rp ${Math.round(totalLastWeek).toLocaleString()} total spent
Top categories: ${topCategories.map(c => `${c.name} (Rp ${Math.round(c.total).toLocaleString()})`).join(', ') || 'none'}
Top payees: ${topPayees.map(p => `${p.name} (Rp ${Math.round(p.total).toLocaleString()})`).join(', ') || 'none'}
Anomalies: ${anomalies.length ? anomalies.map(a => `${a.category} Rp ${Math.round(a.amount).toLocaleString()}`).join(', ') : 'none'}

Focus on actionable observations.`;

    try {
      const resp = await fetch(llm.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${llm.apiKey}` },
        body: JSON.stringify({ model: llm.model, messages: [{ role: 'user', content: prompt }], max_tokens: 300 }),
      });
      const data = await resp.json();
      narrative = data.choices?.[0]?.message?.content || '';
    } catch {}
  }

  return { stats, narrative, anomalies };
}
