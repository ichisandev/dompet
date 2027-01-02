export function formatRupiah(n: number): string {
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString('id-ID');
  return `${n < 0 ? '-' : ''}Rp${formatted}`;
}

export function formatDate(d: string | Date): string {
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function toInputDate(d: string | Date): string {
  return new Date(d).toISOString().slice(0, 10);
}

export function parseNonZeroAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) && value !== 0 ? value : null;
}

export function parsePositiveAmount(raw: string): number | null {
  const value = parseNonZeroAmount(raw);
  return value !== null && value > 0 ? value : null;
}

export function buildTransactionPayload<T extends { amount: string; type: string }>(
  form: T
): (Omit<T, 'amount'> & { amount: number }) | null {
  const amount = parsePositiveAmount(form.amount);
  if (amount === null) return null;
  return {
    ...form,
    amount: form.type === 'Expenses' ? -amount : amount,
  };
}
