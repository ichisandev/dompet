import { prisma } from '../db';

interface SuggestInput {
  payee?: string;
  note?: string;
  amount?: number;
}

interface Suggestion {
  categoryId: string;
  categoryName: string;
  confidence: number;
}

export async function suggestCategories(input: SuggestInput): Promise<Suggestion[]> {
  const scores = new Map<string, { name: string; score: number }>();

  if (input.payee) {
    const matches = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { deletedAt: null, payee: { contains: input.payee } },
      _count: { _all: true },
    });
    for (const m of matches) {
      const prev = scores.get(m.categoryId) || { name: '', score: 0 };
      prev.score += m._count._all * 3;
      scores.set(m.categoryId, prev);
    }
  }

  if (input.note) {
    const words = input.note.toLowerCase().split(/\s+/).filter(w => w.length > 2);
    if (words.length) {
      const txns = await prisma.transaction.findMany({
        where: { deletedAt: null, note: { not: '' } },
        select: { categoryId: true, note: true },
        take: 500,
        orderBy: { date: 'desc' },
      });
      for (const t of txns) {
        const tWords = t.note.toLowerCase().split(/\s+/);
        const overlap = words.filter(w => tWords.includes(w)).length;
        if (overlap > 0) {
          const prev = scores.get(t.categoryId) || { name: '', score: 0 };
          prev.score += overlap * 2;
          scores.set(t.categoryId, prev);
        }
      }
    }
  }

  if (input.amount != null) {
    const lo = input.amount * 0.5;
    const hi = input.amount * 1.5;
    const matches = await prisma.transaction.groupBy({
      by: ['categoryId'],
      where: { deletedAt: null, amount: { gte: lo, lte: hi } },
      _count: { _all: true },
    });
    for (const m of matches) {
      const prev = scores.get(m.categoryId) || { name: '', score: 0 };
      prev.score += m._count._all;
      scores.set(m.categoryId, prev);
    }
  }

  if (scores.size === 0) return [];

  const catIds = [...scores.keys()];
  const cats = await prisma.category.findMany({ where: { id: { in: catIds } } });
  for (const c of cats) {
    const entry = scores.get(c.id);
    if (entry) entry.name = c.name;
  }

  const sorted = [...scores.entries()]
    .filter(([, v]) => v.name)
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, 3);

  const maxScore = sorted[0]?.[1].score || 1;
  return sorted.map(([id, v]) => ({
    categoryId: id,
    categoryName: v.name,
    confidence: Math.round((v.score / maxScore) * 100) / 100,
  }));
}
