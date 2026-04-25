import { PrismaClient } from '@prisma/client';
import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const prisma = new PrismaClient();

async function seed() {
  const csvPath = process.argv[2] || resolve(process.env.HOME || '~', 'Downloads/old_finance_data.csv');
  const raw = readFileSync(csvPath, 'utf-8');
  const records: string[][] = parse(raw, { delimiter: ';', quote: '"', relax_column_count: true });

  const header = records.shift()!;
  console.log(`Parsed ${records.length} rows. Columns: ${header.length}`);

  const accountMap = new Map<string, string>();
  const categoryMap = new Map<string, string>();
  const labelMap = new Map<string, string>();

  // Collect uniques
  const uniqueAccounts = new Map<string, { currency: string }>();
  const uniqueCategories = new Map<string, { envelopeId: number; isCustom: boolean }>();
  const uniqueLabels = new Set<string>();

  for (const row of records) {
    const [account, category, currency, , , , , , , , , , , , , , labels, envelopeId, customCategory] = row;
    if (!uniqueAccounts.has(account)) uniqueAccounts.set(account, { currency });
    if (!uniqueCategories.has(category)) {
      uniqueCategories.set(category, {
        envelopeId: parseInt(envelopeId) || 0,
        isCustom: customCategory === 'true',
      });
    }
    if (labels?.trim()) uniqueLabels.add(labels.trim());
  }

  // Insert accounts
  for (const [name, data] of uniqueAccounts) {
    const a = await prisma.account.create({ data: { name, currency: data.currency } });
    accountMap.set(name, a.id);
  }
  console.log(`Inserted ${uniqueAccounts.size} accounts`);

  // Insert categories
  for (const [name, data] of uniqueCategories) {
    const c = await prisma.category.create({ data: { name, envelopeId: data.envelopeId, isCustom: data.isCustom } });
    categoryMap.set(name, c.id);
  }
  console.log(`Inserted ${uniqueCategories.size} categories`);

  // Insert labels
  for (const name of uniqueLabels) {
    const l = await prisma.label.create({ data: { name } });
    labelMap.set(name, l.id);
  }
  console.log(`Inserted ${uniqueLabels.size} labels`);

  // Insert transactions in batches
  let count = 0;
  const BATCH = 500;
  for (let i = 0; i < records.length; i += BATCH) {
    const batch = records.slice(i, i + BATCH);
    await prisma.$transaction(async (tx) => {
      for (const row of batch) {
        const [account, category, , amount, , type, paymentType, , note, date, , , , warrantyInMonth, transfer, payee, labels] = row;
        const t = await tx.transaction.create({
          data: {
            accountId: accountMap.get(account)!,
            categoryId: categoryMap.get(category)!,
            amount: parseFloat(amount),
            type,
            paymentType,
            note: note || '',
            date: new Date(date),
            transfer: transfer === 'true',
            payee: payee || '',
            warrantyInMonths: parseInt(warrantyInMonth) || 0,
          },
        });
        if (labels?.trim() && labelMap.has(labels.trim())) {
          await tx.transactionLabel.create({
            data: { transactionId: t.id, labelId: labelMap.get(labels.trim())! },
          });
        }
        count++;
      }
    });
    console.log(`  ...${Math.min(i + BATCH, records.length)}/${records.length} transactions`);
  }
  console.log(`Done. Inserted ${count} transactions.`);
}

seed().catch(console.error).finally(() => prisma.$disconnect());
