import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTransactionPayload,
  formatRupiah,
  parseNonZeroAmount,
  parsePositiveAmount,
  toInputDate,
} from './utils';

test('formatRupiah formats positive, zero, and negative values', () => {
  assert.equal(formatRupiah(0), 'Rp0');
  assert.equal(formatRupiah(25000), 'Rp25.000');
  assert.equal(formatRupiah(-1250000), '-Rp1.250.000');
});

test('toInputDate returns YYYY-MM-DD for ISO string and Date', () => {
  assert.equal(toInputDate('2026-05-14T10:30:00.000Z'), '2026-05-14');
  assert.equal(toInputDate(new Date('2026-12-01T00:00:00.000Z')), '2026-12-01');
});

test('parseNonZeroAmount accepts positive and negative numbers and rejects zero/invalid inputs', () => {
  assert.equal(parseNonZeroAmount('25000'), 25000);
  assert.equal(parseNonZeroAmount(' 12.5 '), 12.5);
  assert.equal(parseNonZeroAmount('-50'), -50);
  assert.equal(parseNonZeroAmount(' -0.5 '), -0.5);
  assert.equal(parseNonZeroAmount('0'), null);
  assert.equal(parseNonZeroAmount('-0'), null);
  assert.equal(parseNonZeroAmount(''), null);
  assert.equal(parseNonZeroAmount('   '), null);
  assert.equal(parseNonZeroAmount('abc'), null);
  assert.equal(parseNonZeroAmount('Infinity'), null);
  assert.equal(parseNonZeroAmount('NaN'), null);
});

test('parsePositiveAmount accepts positive numbers and rejects invalid inputs', () => {
  assert.equal(parsePositiveAmount('25000'), 25000);
  assert.equal(parsePositiveAmount(' 12.5 '), 12.5);
  assert.equal(parsePositiveAmount(''), null);
  assert.equal(parsePositiveAmount('   '), null);
  assert.equal(parsePositiveAmount('0'), null);
  assert.equal(parsePositiveAmount('-50'), null);
  assert.equal(parsePositiveAmount('abc'), null);
  assert.equal(parsePositiveAmount('Infinity'), null);
  assert.equal(parsePositiveAmount('NaN'), null);
});

test('buildTransactionPayload signs Expenses negative and Income positive', () => {
  const base = {
    accountId: 'acc-1',
    categoryId: 'cat-1',
    note: 'Lunch',
    date: '2026-05-14',
  };

  assert.deepEqual(
    buildTransactionPayload({ ...base, amount: '35000', type: 'Expenses' }),
    { ...base, amount: -35000, type: 'Expenses' },
  );

  assert.deepEqual(
    buildTransactionPayload({ ...base, amount: '500000', type: 'Income' }),
    { ...base, amount: 500000, type: 'Income' },
  );

  assert.equal(buildTransactionPayload({ ...base, amount: '0', type: 'Expenses' }), null);
  assert.equal(buildTransactionPayload({ ...base, amount: '', type: 'Income' }), null);
  assert.equal(buildTransactionPayload({ ...base, amount: '-100', type: 'Expenses' }), null);
});
