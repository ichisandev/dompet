import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const accounts = [
  { name: 'Cash', color: 0, assetType: 'cash', initialBalance: 500000 },
  { name: 'Bank Account', color: 1, assetType: 'cash', initialBalance: 5000000 },
  { name: 'E-Wallet', color: 2, assetType: 'cash', initialBalance: 200000 },
  { name: 'Savings', color: 3, assetType: 'cash', initialBalance: 10000000 },
];

const categories = [
  'Food & Drinks', 'Transport', 'Shopping', 'Bills & Utilities', 'Entertainment',
  'Health', 'Education', 'Groceries', 'Salary', 'Freelance', 'Gift', 'Transfer',
];

const labels = [
  { name: 'Essential', color: 0 },
  { name: 'Recurring', color: 1 },
  { name: 'Impulse', color: 2 },
];

async function seed() {
  console.log('Seeding sample data...');

  // Accounts
  const accs = await Promise.all(
    accounts.map(a => prisma.account.create({ data: a }))
  );

  // Categories
  const cats = await Promise.all(
    categories.map(name => prisma.category.create({ data: { name } }))
  );

  // Labels
  await Promise.all(labels.map(l => prisma.label.create({ data: l })));

  // Generate 3 months of transactions
  const now = new Date();
  const expenseCats = cats.filter(c => !['Salary', 'Freelance', 'Gift', 'Transfer'].includes(c.name));
  const incomeCats = cats.filter(c => ['Salary', 'Freelance'].includes(c.name));

  for (let m = 2; m >= 0; m--) {
    const month = new Date(now.getFullYear(), now.getMonth() - m, 1);

    // Salary on 1st
    await prisma.transaction.create({
      data: {
        accountId: accs[1].id, categoryId: incomeCats[0].id,
        amount: 8000000, type: 'Income', note: 'Monthly salary',
        date: new Date(month.getFullYear(), month.getMonth(), 1),
      },
    });

    // Freelance mid-month
    if (Math.random() > 0.3) {
      await prisma.transaction.create({
        data: {
          accountId: accs[1].id, categoryId: incomeCats[1].id,
          amount: 1000000 + Math.floor(Math.random() * 2000000), type: 'Income',
          note: 'Freelance project', date: new Date(month.getFullYear(), month.getMonth(), 15),
        },
      });
    }

    // Daily expenses
    for (let d = 1; d <= 28; d++) {
      const numTx = 1 + Math.floor(Math.random() * 3);
      for (let t = 0; t < numTx; t++) {
        const cat = expenseCats[Math.floor(Math.random() * expenseCats.length)];
        const acc = accs[Math.floor(Math.random() * 3)]; // not savings
        const amounts: Record<string, [number, number]> = {
          'Food & Drinks': [15000, 80000], 'Transport': [5000, 50000], 'Shopping': [20000, 500000],
          'Bills & Utilities': [50000, 300000], 'Entertainment': [20000, 150000], 'Health': [30000, 200000],
          'Education': [50000, 500000], 'Groceries': [30000, 200000],
        };
        const [min, max] = amounts[cat.name] || [10000, 100000];
        const amount = min + Math.floor(Math.random() * (max - min));

        await prisma.transaction.create({
          data: {
            accountId: acc.id, categoryId: cat.id,
            amount: -amount, type: 'Expenses',
            note: `${cat.name} expense`,
            date: new Date(month.getFullYear(), month.getMonth(), d),
          },
        });
      }
    }
  }

  const txCount = await prisma.transaction.count();
  console.log(`Done! Created ${accs.length} accounts, ${cats.length} categories, ${labels.length} labels, ${txCount} transactions`);
}

seed().catch(console.error).finally(() => prisma.$disconnect());
