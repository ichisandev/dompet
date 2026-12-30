export interface NotificationInput {
  package: string;
  title: string;
  text: string;
  timestamp?: string | number;
  accountName?: string;
}

export interface ParsedTransaction {
  accountName: string;
  autoCreateAccount: boolean;
  type: 'Income' | 'Expenses';
  amount: number; // positive magnitude; caller applies sign
  payee: string;
  note: string;
  date: Date;
  matchedSource: string;
}

export type ParseResult =
  | { ok: true; data: ParsedTransaction }
  | { ok: false; reason: string };

interface AppRule {
  accountName: string;
  isEwallet: boolean;
  autoCreateAccount?: boolean;
}

const APP_MAP: Record<string, AppRule> = {
  'com.gojek.gopay': { accountName: 'Gopay', isEwallet: true },
  'com.gojek.app': { accountName: 'Gopay', isEwallet: true },
  'gopay': { accountName: 'Gopay', isEwallet: true },
  'gojek': { accountName: 'Gopay', isEwallet: true },

  'com.bcadigital.blu': { accountName: 'Blu', isEwallet: false, autoCreateAccount: true },
  'blu': { accountName: 'Blu', isEwallet: false, autoCreateAccount: true },

  'net.myinfosys.permatamobilex': { accountName: 'Permata', isEwallet: false },
  'permata': { accountName: 'Permata', isEwallet: false },

  'ovo.id': { accountName: 'Ovo', isEwallet: true },
  'ovo': { accountName: 'Ovo', isEwallet: true },

  'com.btpn.dc': { accountName: 'Jenius', isEwallet: false },
  'jenius': { accountName: 'Jenius', isEwallet: false },

  'id.dana': { accountName: 'DANA', isEwallet: true },
  'dana': { accountName: 'DANA', isEwallet: true },

  'com.shopee.id': { accountName: 'Shopee Pay', isEwallet: true },
  'shopeepay': { accountName: 'Shopee Pay', isEwallet: true },
};

const OTP_PATTERNS = [
  /\bkode\s*otp\b/i,
  /\botp\b/i,
  /\bkode\s*verifikasi\b/i,
  /\bverification\s*code\b/i,
  /\bjangan\s+(?:bagikan|berikan|sebarkan)\b/i,
  /\brahasia\b.*\bkode\b/i,
];

const PROMO_PATTERNS = [
  /\bdiskon\b/i,
  /\bpromo\b/i,
  /\bvoucher\b/i,
  /\bcashback\s+(?:hingga|s\/?d|sampai|up\s+to)\b/i,
  /\bhemat\s+(?:hingga|s\/?d|sampai)\b/i,
  /\bklaim\s+sekarang\b/i,
  /\bburuan\b/i,
  /\bkhusus\s+buat\s+kamu\b/i,
  /\bpenawaran\b/i,
  /\bgratis\s+ongkir\b/i,
  /\bmenangin\b/i,
  /\bundian\b/i,
  /\bjangan\s+lewatkan\b/i,
  /\bcek\s+sekarang\b/i,
  /\bserbu\b/i,
  /\bflash\s+sale\b/i,
  /\bdapatkan\b/i,
  /\bmenanti\b/i,
];

const INCOME_PATTERNS = [
  /\buang\s+masuk\b/i,
  /\bdana\s+masuk\b/i,
  /\bsaldo\s+masuk\b/i,
  /\bsaldo\s+.*\bbertambah\b/i,
  /\btransfer\s+masuk\b/i,
  /\bkamu\s+menerima\b/i,
  /\banda\s+menerima\b/i,
  /\bmenerima\s+(?:transfer|uang|dana|pembayaran|saldo)\b/i,
  /\bterima\s+(?:transfer|uang|dana)\b/i,
  /\bditerima\s+dari\b/i,
  /\bberhasil\s+masuk\b/i,
  /\bmasuk\s+ke\s+(?:rekening|saldo|blu|gopay|ovo|jenius|permata)\b/i,
  /\brefund\b/i,
  /\bcashback\s+(?:masuk|berhasil|diterima)\b/i,
  /\b(?:kredit|credited|received)\b/i,
  /\btop[\s-]*up\s+(?:masuk|saldo)\b/i,
];

const EXPENSE_PATTERNS = [
  /\bpembayaran\b/i,
  /\bberhasil\s+(?:bayar|dibayar|dibayarkan)\b/i,
  /\bkamu\s+(?:baru\s+saja\s+)?(?:bayar|membayar)\b/i,
  /\banda\s+(?:telah\s+)?membayar\b/i,
  /\bbayar\s+(?:di|ke|sebesar|rp|idr)\b/i,
  /\bpembelian\s+berhasil\b/i,
  /\btransaksi\s+(?:qris\s+)?(?:debit\s+)?berhasil\b/i,
  /\btransaksi\s+debit\b/i,
  /\btransfer\s+(?:berhasil|ke\b|sebesar\b|rp|idr)\b/i,
  /\bberhasil\s+(?:kirim|transfer|ditransfer)\b/i,
  /\bkirim\s+uang\s+berhasil\b/i,
  /\btelah\s+dikirim\b/i,
  /\bterpotong\b/i,
  /\b(?:debit|debited|deducted|paid|payment|purchase|sent)\b/i,
  /\bqris\b/i,
  /\btagihan\s+berhasil\b/i,
  /\bpengeluaran\b/i,
];

const TOPUP_PATTERN = /\btop[\s-]*up\b/i;

/**
 * Parses Indonesian Rupiah amounts like:
 *   Rp50.000 | Rp 50.000,00 | Rp. 1.250.000 | IDR 75,000.00 | Rp15,000 | Rp 50000
 */
export function extractIdrAmount(text: string): number | null {
  // Strip trailing balance info so we don't accidentally grab remaining balance
  const cleaned = text.replace(
    /(?:saldo\s+(?:akhir|sekarang|tersedia|saat\s+ini)|sisa\s+saldo|balance)\s*[:.]?\s*(?:rp\.?|idr)?\s*[\d.,]+/gi,
    ' '
  );

  const regex = /(?:rp\.?|idr)\s*([0-9][0-9.,]*)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(cleaned)) !== null) {
    const raw = match[1].replace(/[.,]+$/, '');
    const parsed = parseIndonesianNumber(raw);
    if (parsed !== null && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

export function parseIndonesianNumber(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;

  // Case 1: Both '.' and ',' present -> whichever appears last is decimal separator
  if (s.includes('.') && s.includes(',')) {
    const lastDot = s.lastIndexOf('.');
    const lastComma = s.lastIndexOf(',');
    if (lastComma > lastDot) {
      // Indonesian: 1.250.000,50
      const normalized = s.replace(/\./g, '').replace(',', '.');
      const n = Number(normalized);
      return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
    } else {
      // English: 1,250,000.50
      const normalized = s.replace(/,/g, '');
      const n = Number(normalized);
      return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
    }
  }

  // Case 2: Only ',' present
  if (s.includes(',')) {
    const parts = s.split(',');
    // e.g. 50000,00 (decimal) vs 50,000 or 1,250,000 (thousands)
    if (parts.length === 2 && parts[1].length <= 2) {
      const n = Number(`${parts[0]}.${parts[1]}`);
      return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
    }
    if (parts.slice(1).every((p) => p.length === 3)) {
      const n = Number(parts.join(''));
      return Number.isFinite(n) ? n : null;
    }
    const n = Number(s.replace(/,/g, ''));
    return Number.isFinite(n) ? n : null;
  }

  // Case 3: Only '.' present
  if (s.includes('.')) {
    const parts = s.split('.');
    // e.g. 50000.00 (decimal) vs 50.000 or 1.250.000 (thousands)
    if (parts.length === 2 && parts[1].length <= 2) {
      const n = Number(s);
      return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
    }
    if (parts.slice(1).every((p) => p.length === 3)) {
      const n = Number(parts.join(''));
      return Number.isFinite(n) ? n : null;
    }
    const n = Number(s.replace(/\./g, ''));
    return Number.isFinite(n) ? n : null;
  }

  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function extractPayee(text: string): string {
  // Remove balance tail first
  const cleaned = text
    .replace(/(?:saldo\s+(?:akhir|sekarang|tersedia|saat\s+ini)|sisa\s+saldo|balance).*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const patterns = [
    /\b(?:di|at|merchant)\s+([A-Za-z0-9][A-Za-z0-9 &.'\-/]{1,45}?)(?=\s+(?:berhasil|sukses|pada|sebesar|dengan|senilai|pakai|menggunakan|via|seharga|rp\.?|idr|telah|sudah)\b|[.,!]|$)/i,
    /\b(?:ke|to)\s+([A-Za-z0-9][A-Za-z0-9 &.'\-/]{1,45}?)(?=\s+(?:berhasil|sukses|pada|sebesar|dengan|senilai|pakai|menggunakan|via|rp\.?|idr|telah|sudah)\b|[.,!]|$)/i,
    /\b(?:dari|from)\s+([A-Za-z0-9][A-Za-z0-9 &.'\-/]{1,45}?)(?=\s+(?:berhasil|sukses|ke|pada|sebesar|dengan|senilai|rp\.?|idr|telah|sudah)\b|[.,!]|$)/i,
  ];

  const skipPayees = /^(?:rekening|saldo|bluaccount|gopay|ovo|ovo cash|jenius|permata|rekening permata anda)$/i;

  for (const re of patterns) {
    const m = cleaned.match(re);
    if (m && m[1]) {
      const candidate = m[1].trim().replace(/[-–:,.\s]+$/, '');
      if (candidate.length >= 2 && !skipPayees.test(candidate)) {
        return candidate;
      }
    }
  }
  return '';
}

function parseTimestamp(ts?: string | number): Date {
  if (ts == null || ts === '') return new Date();
  if (typeof ts === 'number') {
    return new Date(ts < 1e12 ? ts * 1000 : ts);
  }
  const num = Number(ts);
  if (!Number.isNaN(num) && /^\d+$/.test(ts.trim())) {
    return new Date(num < 1e12 ? num * 1000 : num);
  }
  const d = new Date(ts);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export function parseNotification(input: NotificationInput): ParseResult {
  const pkgKey = (input.package || '').trim().toLowerCase();
  const title = (input.title || '').trim();
  const text = (input.text || '').trim();
  const combined = `${title} ${text}`.trim();

  if (!combined) {
    return { ok: false, reason: 'empty_notification' };
  }

  // 1. Always ignore OTP / security codes
  if (OTP_PATTERNS.some((re) => re.test(combined))) {
    return { ok: false, reason: 'otp_or_security_code' };
  }

  // 2. Identify source app / account
  const rule = APP_MAP[pkgKey];
  const accountName = input.accountName?.trim() || rule?.accountName;
  if (!accountName) {
    return { ok: false, reason: `unsupported_package:${input.package}` };
  }

  // 3. Extract amount
  const amount = extractIdrAmount(combined);
  if (amount === null || amount <= 0) {
    return { ok: false, reason: 'no_amount_found' };
  }

  // 4. Determine transaction type & filter promos
  const isIncomeSignal = INCOME_PATTERNS.some((re) => re.test(combined));
  const isExpenseSignal = EXPENSE_PATTERNS.some((re) => re.test(combined));
  const isTopUp = TOPUP_PATTERN.test(combined);
  const isPromo = PROMO_PATTERNS.some((re) => re.test(combined));

  // If it looks like a promo and has no explicit income/expense confirmation, skip
  if (isPromo && !isIncomeSignal && !isExpenseSignal && !(isTopUp && /\bberhasil\b/i.test(combined))) {
    return { ok: false, reason: 'promo_or_marketing' };
  }

  let type: 'Income' | 'Expenses' | null = null;

  if (isTopUp && /\b(?:berhasil|sukses|masuk|completed|success)\b/i.test(combined)) {
    // Top-up into an e-wallet (GoPay/OVO/DANA) is Income for that wallet,
    // unless it explicitly says "ke <other>"; top-up from a bank is Expense.
    if (rule?.isEwallet) {
      type = /\btop[\s-]*up\s+ke\b/i.test(combined) ? 'Expenses' : 'Income';
    } else {
      type = 'Expenses';
    }
  } else if (isIncomeSignal && !isExpenseSignal) {
    type = 'Income';
  } else if (isExpenseSignal && !isIncomeSignal) {
    type = 'Expenses';
  } else if (isIncomeSignal && isExpenseSignal) {
    // Disambiguate phrases like "Kamu menerima transfer Rp50.000" (both "menerima" and "transfer")
    if (/\b(?:menerima|terima|diterima|uang\s+masuk|dana\s+masuk|transfer\s+masuk|saldo\s+masuk|refund|credited|received)\b/i.test(combined)) {
      type = 'Income';
    } else {
      type = 'Expenses';
    }
  }

  if (!type) {
    return { ok: false, reason: 'no_transaction_signal' };
  }

  const payee = extractPayee(text) || extractPayee(title);
  const rawNote = title && text ? `${title}: ${text}` : (text || title);
  const note = `[Auto] ${rawNote}`.slice(0, 240);

  return {
    ok: true,
    data: {
      accountName,
      autoCreateAccount: Boolean(rule?.autoCreateAccount),
      type,
      amount,
      payee,
      note,
      date: parseTimestamp(input.timestamp),
      matchedSource: pkgKey || accountName.toLowerCase(),
    },
  };
}
