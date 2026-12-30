import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractIdrAmount,
  extractPayee,
  parseNotification,
} from './notificationParser';

test('extractIdrAmount parses Indonesian and English IDR formats and ignores balance', () => {
  assert.equal(extractIdrAmount('Kamu bayar Rp25.000 di Indomaret'), 25000);
  assert.equal(extractIdrAmount('Pembayaran sebesar Rp 1.250.000,50 berhasil'), 1250000.5);
  assert.equal(extractIdrAmount('Transaksi Debit IDR 75,000.00 di ALFAMART'), 75000);
  assert.equal(extractIdrAmount('Bayar Rp. 15.000,00. Saldo akhir Rp 2.500.000,00'), 15000);
  assert.equal(extractIdrAmount('Saldo akhir Rp 2.500.000. Kamu bayar Rp 35.000'), 35000);
  assert.equal(extractIdrAmount('Promo menarik hari ini tanpa angka'), null);
});

test('GoPay expense, transfer, top-up, and promo notifications', () => {
  const expense = parseNotification({
    package: 'com.gojek.gopay',
    title: 'Pembayaran berhasil',
    text: 'Kamu baru saja bayar Rp25.000 di Indomaret pakai GoPay.',
  });
  assert.equal(expense.ok, true);
  if (expense.ok) {
    assert.equal(expense.data.accountName, 'Gopay');
    assert.equal(expense.data.type, 'Expenses');
    assert.equal(expense.data.amount, 25000);
    assert.equal(expense.data.payee, 'Indomaret');
  }

  const topup = parseNotification({
    package: 'com.gojek.gopay',
    title: 'Top up GoPay berhasil',
    text: 'Saldo GoPay kamu bertambah Rp200.000 dari Bank BCA.',
  });
  assert.equal(topup.ok, true);
  if (topup.ok) {
    assert.equal(topup.data.type, 'Income');
    assert.equal(topup.data.amount, 200000);
    assert.equal(topup.data.payee, 'Bank BCA');
  }

  const promo = parseNotification({
    package: 'com.gojek.app',
    title: 'Promo GoFood!',
    text: 'Diskon 50% hingga Rp30.000 khusus buat kamu, buruan pesan!',
  });
  assert.equal(promo.ok, false);
  if (!promo.ok) {
    assert.equal(promo.reason, 'promo_or_marketing');
  }

  const otp = parseNotification({
    package: 'com.gojek.gopay',
    title: 'Kode OTP Gojek',
    text: 'Jangan bagikan kode OTP 123456 untuk transaksi Rp50.000',
  });
  assert.equal(otp.ok, false);
  if (!otp.ok) {
    assert.equal(otp.reason, 'otp_or_security_code');
  }
});

test('Blu by BCA Digital QRIS, transfer out, and incoming transfer', () => {
  const qris = parseNotification({
    package: 'com.bcadigital.blu',
    title: 'Transaksi QRIS Berhasil',
    text: 'Pembayaran QRIS sebesar Rp 35.000 di Kopi Kenangan berhasil. Saldo akhir Rp 1.200.000.',
  });
  assert.equal(qris.ok, true);
  if (qris.ok) {
    assert.equal(qris.data.accountName, 'Blu');
    assert.equal(qris.data.autoCreateAccount, true);
    assert.equal(qris.data.type, 'Expenses');
    assert.equal(qris.data.amount, 35000);
    assert.equal(qris.data.payee, 'Kopi Kenangan');
  }

  const incoming = parseNotification({
    package: 'com.bcadigital.blu',
    title: 'Dana Masuk',
    text: 'Kamu menerima transfer Rp 500.000,00 dari JOHN DOE ke bluAccount.',
  });
  assert.equal(incoming.ok, true);
  if (incoming.ok) {
    assert.equal(incoming.data.type, 'Income');
    assert.equal(incoming.data.amount, 500000);
    assert.equal(incoming.data.payee, 'JOHN DOE');
  }

  const bankTopup = parseNotification({
    package: 'com.bcadigital.blu',
    title: 'Top Up Berhasil',
    text: 'Top up GoPay sebesar Rp 100.000,00 berhasil.',
  });
  assert.equal(bankTopup.ok, true);
  if (bankTopup.ok) {
    assert.equal(bankTopup.data.type, 'Expenses');
    assert.equal(bankTopup.data.amount, 100000);
  }
});

test('Permata and OVO notifications', () => {
  const permata = parseNotification({
    package: 'net.myinfosys.PermataMobileX',
    title: 'PermataMobile X',
    text: 'Transaksi Debit IDR 75,000.00 di ALFAMART berhasil.',
  });
  assert.equal(permata.ok, true);
  if (permata.ok) {
    assert.equal(permata.data.accountName, 'Permata');
    assert.equal(permata.data.type, 'Expenses');
    assert.equal(permata.data.amount, 75000);
    assert.equal(permata.data.payee, 'ALFAMART');
  }

  const ovoExpense = parseNotification({
    package: 'ovo.id',
    title: 'Pembayaran Berhasil',
    text: 'Pembayaran sebesar Rp42.000 di GrabFood dengan OVO Cash berhasil!',
  });
  assert.equal(ovoExpense.ok, true);
  if (ovoExpense.ok) {
    assert.equal(ovoExpense.data.accountName, 'Ovo');
    assert.equal(ovoExpense.data.type, 'Expenses');
    assert.equal(ovoExpense.data.amount, 42000);
    assert.equal(ovoExpense.data.payee, 'GrabFood');
  }

  const ovoTopup = parseNotification({
    package: 'ovo.id',
    title: 'Top Up Berhasil',
    text: 'Top Up OVO Cash sebesar Rp100.000 berhasil!',
  });
  assert.equal(ovoTopup.ok, true);
  if (ovoTopup.ok) {
    assert.equal(ovoTopup.data.accountName, 'Ovo');
    assert.equal(ovoTopup.data.type, 'Income');
    assert.equal(ovoTopup.data.amount, 100000);
  }
});

test('extractPayee cleans trailing words', () => {
  assert.equal(extractPayee('Transfer Rp150.000 ke BUDI SANTOSO berhasil.'), 'BUDI SANTOSO');
  assert.equal(extractPayee('Kamu menerima Rp50.000 dari ANI.'), 'ANI');
});
