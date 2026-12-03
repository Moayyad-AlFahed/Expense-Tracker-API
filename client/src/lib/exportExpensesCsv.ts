import { api } from '../api/client';
import type { Expense } from '../api/types';

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function fetchAllExpensesForExport(params: {
  fromDate?: string;
  toDate?: string;
}): Promise<Expense[]> {
  const pageSize = 100;
  let pageNumber = 1;
  const all: Expense[] = [];
  let totalCount = Infinity;

  while (all.length < totalCount) {
    const res = await api.getExpenses({
      pageNumber,
      pageSize,
      fromDate: params.fromDate,
      toDate: params.toDate,
      sortBy: 'date',
      isDecending: false,
    });
    totalCount = res.totalCount;
    all.push(...res.items);
    if (res.items.length === 0) break;
    pageNumber += 1;
  }

  return all;
}

export function buildExpensesCsv(
  expenses: Expense[],
  headers: {
    date: string;
    category: string;
    description: string;
    amount: string;
  },
): string {
  const headerRow = [
    headers.date,
    headers.category,
    headers.description,
    headers.amount,
  ]
    .map(escapeCsvCell)
    .join(',');

  const body = expenses.map((e) =>
    [
      escapeCsvCell(e.date.slice(0, 10)),
      escapeCsvCell(e.categoryName ?? ''),
      escapeCsvCell(e.description ?? ''),
      String(e.amount),
    ].join(','),
  );

  return `\uFEFF${[headerRow, ...body].join('\r\n')}`;
}

export function csvFilename(fromDate: string, toDate: string): string {
  if (fromDate && toDate) return `expenses-${fromDate}-${toDate}.csv`;
  if (fromDate) return `expenses-from-${fromDate}.csv`;
  if (toDate) return `expenses-to-${toDate}.csv`;
  return 'expenses-all.csv';
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}