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
