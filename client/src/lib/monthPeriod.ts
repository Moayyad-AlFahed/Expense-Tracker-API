export function previousMonthYear(
  month: number,
  year: number,
): { month: number; year: number } {
  if (month <= 1) return { month: 12, year: year - 1 };
  return { month: month - 1, year };
}

export function formatDelta(
  current: number,
  previous: number,
  formatMoney: (n: number) => string,
  labels: { noPrior: string; up: string; down: string; flat: string },
): string {
  if (previous === 0) return labels.noPrior;
  const diff = current - previous;
  const pct = Math.round((diff / previous) * 100);
  if (diff === 0) return labels.flat;
  const sign = diff > 0 ? '+' : '';
  if (diff > 0) {
    return `${labels.up}: ${sign}${formatMoney(diff)} (${sign}${pct}%)`;
  }
  return `${labels.down}: ${formatMoney(diff)} (${pct}%)`;
}