export function formatRupiah(n: number): string {
  const abs = Math.abs(n);
  const formatted = abs.toLocaleString('id-ID');
  return `${n < 0 ? '-' : ''}Rp${formatted}`;
}

export function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
