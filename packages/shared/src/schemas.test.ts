import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAccountSchema,
  createCategorySchema,
  createLabelSchema,
  createTransactionSchema,
  dashboardQuerySchema,
  reconcileSchema,
  updateTransactionSchema,
} from './schemas';

const UUID_A = '11111111-1111-4111-8111-111111111111';
const UUID_B = '22222222-2222-4222-8222-222222222222';

test('createTransactionSchema applies defaults and rejects invalid fields', () => {
  const parsed = createTransactionSchema.parse({
    accountId: UUID_A,
    categoryId: UUID_B,
    amount: -25000,
    type: 'Expenses',
    date: '2026-05-14',
  });
  assert.equal(parsed.paymentType, 'CASH');
  assert.equal(parsed.note, '');
  assert.equal(parsed.transfer, false);
  assert.equal(parsed.payee, '');
  assert.equal(parsed.warrantyInMonths, 0);
  assert.deepEqual(parsed.labelIds, []);

  assert.throws(() =>
    createTransactionSchema.parse({
      accountId: 'not-a-uuid',
      categoryId: UUID_B,
      amount: 100,
      type: 'Income',
      date: '2026-05-14',
    }),
  );

  assert.throws(() =>
    createTransactionSchema.parse({
      accountId: UUID_A,
      categoryId: UUID_B,
      amount: 100,
      type: 'Transfer',
      date: '2026-05-14',
    }),
  );
});

test('updateTransactionSchema allows partial updates with expectedUpdatedAt', () => {
  const parsed = updateTransactionSchema.parse({
    note: 'Updated note',
    expectedUpdatedAt: '2026-05-14T00:00:00.000Z',
  });
  assert.equal(parsed.note, 'Updated note');
  assert.equal(parsed.expectedUpdatedAt, '2026-05-14T00:00:00.000Z');
  assert.equal(parsed.accountId, undefined);
});

test('account, category, label, reconcile, and dashboard schemas enforce constraints', () => {
  const account = createAccountSchema.parse({ name: 'BCA' });
  assert.equal(account.currency, 'IDR');
  assert.equal(account.assetType, 'cash');
  assert.equal(account.initialBalance, 0);
  assert.throws(() => createAccountSchema.parse({ name: '' }));
  assert.throws(() => createAccountSchema.parse({ name: 'Gold', assetType: 'crypto' }));

  const category = createCategorySchema.parse({ name: 'Food' });
  assert.equal(category.color, 0);
  assert.equal(category.isCustom, false);
  assert.throws(() => createCategorySchema.parse({ name: '' }));

  const label = createLabelSchema.parse({ name: 'Work' });
  assert.equal(label.color, 0);
  assert.throws(() => createLabelSchema.parse({ name: '' }));

  const reconcile = reconcileSchema.parse({ accountId: UUID_A, actualBalance: 150000 });
  assert.equal(reconcile.actualBalance, 150000);
  assert.throws(() => reconcileSchema.parse({ accountId: 'bad', actualBalance: 150000 }));

  const dash = dashboardQuerySchema.parse({});
  assert.equal(dash.granularity, 'monthly');
  assert.throws(() => dashboardQuerySchema.parse({ granularity: 'daily' }));
});
