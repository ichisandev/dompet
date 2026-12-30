import { prisma } from '../db';

function daysSince(date: Date): number {
  return Math.max(1, (Date.now() - date.getTime()) / 86400000);
}

function noteWords(text?: string): string[] {
  return text ? text.toLowerCase().split(/\s+/).filter(w => w.length > 2) : [];
}

export async function suggestCategory(payee?: string, note?: string, amount?: number): Promise<{ categoryId: string; categoryName: string; confidence: number }[]> {
  const { suggestCategories } = await import('./categorySuggest');
  return suggestCategories({ payee, note, amount });
}

export async function suggestAccount(payee?: string, note?: string, categoryId?: string) {
  const where: any = { deletedAt: null };
  if (payee) where.payee = { contains: payee };
  if (categoryId) where.categoryId = categoryId;

  const txns = await prisma.transaction.findMany({
    where,
    select: { accountId: true, date: true, note: true },
    orderBy: { date: 'desc' },
    take: 200,
  });

  const words = noteWords(note);
  const scores = new Map<string, number>();

  for (const t of txns) {
    let weight = 1 / daysSince(t.date);
    if (words.length) {
      const tWords = t.note.toLowerCase().split(/\s+/);
      const overlap = words.filter(w => tWords.includes(w)).length;
      if (!payee && overlap === 0) continue;
      weight *= 1 + overlap;
    }
    scores.set(t.accountId, (scores.get(t.accountId) || 0) + weight);
  }

  if (!scores.size) return [];

  const sorted = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const max = sorted[0][1];
  const accounts = await prisma.account.findMany({ where: { id: { in: sorted.map(s => s[0]) } } });
  const nameMap = new Map(accounts.map(a => [a.id, a.name]));

  return sorted
    .filter(([id]) => nameMap.has(id))
    .map(([id, score]) => ({
      accountId: id,
      accountName: nameMap.get(id)!,
      confidence: Math.round((score / max) * 100) / 100,
    }));
}

export async function suggestLabels(payee?: string, note?: string, categoryId?: string) {
  const where: any = { deletedAt: null };
  if (payee) where.payee = { contains: payee };
  if (categoryId) where.categoryId = categoryId;

  const txns = await prisma.transaction.findMany({
    where,
    select: { id: true, date: true, note: true, labels: { select: { labelId: true } } },
    orderBy: { date: 'desc' },
    take: 200,
  });

  const words = noteWords(note);
  const scores = new Map<string, number>();

  for (const t of txns) {
    let weight = 1 / daysSince(t.date);
    if (words.length) {
      const tWords = t.note.toLowerCase().split(/\s+/);
      const overlap = words.filter(w => tWords.includes(w)).length;
      if (!payee && overlap === 0) continue;
      weight *= 1 + overlap;
    }
    for (const l of t.labels) {
      scores.set(l.labelId, (scores.get(l.labelId) || 0) + weight);
    }
  }

  if (!scores.size) return [];

  const sorted = [...scores.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = sorted[0][1];
  const labels = await prisma.label.findMany({ where: { id: { in: sorted.map(s => s[0]) } } });
  const nameMap = new Map(labels.map(l => [l.id, l.name]));

  return sorted
    .filter(([id]) => nameMap.has(id))
    .map(([id, score]) => ({
      labelId: id,
      labelName: nameMap.get(id)!,
      confidence: Math.round((score / max) * 100) / 100,
    }));
}

export async function suggestNote(payee?: string) {
  if (!payee) return [];

  const txns = await prisma.transaction.findMany({
    where: { deletedAt: null, payee: { contains: payee }, note: { not: '' } },
    select: { note: true, date: true },
    orderBy: { date: 'desc' },
    take: 100,
  });

  const scores = new Map<string, number>();
  for (const t of txns) {
    scores.set(t.note, (scores.get(t.note) || 0) + 1 / daysSince(t.date));
  }

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([n]) => n);
}
