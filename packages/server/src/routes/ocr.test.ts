import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDate, parseAmount, parseHistoryText, parseReceiptText } from './ocr';

test('parseAmount handles Indonesian dots, commas, and invalid strings', () => {
  assert.equal(parseAmount('Rp 25.000'), 25000);
  assert.equal(parseAmount('1.250.000'), 1250000);
  assert.equal(parseAmount('75,000'), 75000);
  assert.equal(parseAmount('42500'), 42500);
  assert.equal(parseAmount('no digits'), 0);
});

test('normalizeDate normalizes DD/MM/YYYY and short years', () => {
  assert.equal(normalizeDate('25/05/2026'), '2026-05-25');
  assert.equal(normalizeDate('25-05-26'), '2026-05-25');
  assert.equal(normalizeDate('05/12/2026'), '2026-05-12');
});

test('parseReceiptText extracts merchant, date, and total', () => {
  const receipt = parseReceiptText([
    'KOPI KENANGAN',
    '25/05/2026',
    'Es Kopi Susu 22.000',
    'Total: Rp 22.000',
  ].join('\n'));

  assert.equal(receipt.payee, 'KOPI KENANGAN');
  assert.equal(receipt.date, '2026-05-25');
  assert.equal(receipt.amount, 22000);
  assert.equal(receipt.type, 'Expenses');
});

test('parseHistoryText classifies income and expense lines', () => {
  const txs = parseHistoryText([
    '25/05/2026',
    'Top up GoPay +Rp 100.000',
    'Indomaret -Rp 25.000',
  ].join('\n'));

  assert.equal(txs.length, 2);
  assert.equal(txs[0].type, 'Income');
  assert.equal(txs[0].amount, 100000);
  assert.equal(txs[0].date, '2026-05-25');
  assert.equal(txs[1].type, 'Expenses');
  assert.equal(txs[1].amount, 25000);
  assert.equal(txs[1].date, '2026-05-25');
});
