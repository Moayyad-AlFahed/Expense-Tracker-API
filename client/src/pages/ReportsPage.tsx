import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { getErrorMessage } from '../api/errors';
import { QueryError } from '../components/QueryError';
import {
  buildExpensesCsv,
  csvFilename,
  downloadTextFile,
  fetchAllExpensesForExport,
} from '../lib/exportExpensesCsv';
import { formatDate, formatMoney, formatPercent, monthName } from '../lib/format';

const now = new Date();

export function ReportsPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [exportFrom, setExportFrom] = useState('');
  const [exportTo, setExportTo] = useState('');
  const [exportBusy, setExportBusy] = useState(false);
  const [exportError, setExportError] = useState<unknown>(null);

  const invalidExportRange = Boolean(
    exportFrom && exportTo && exportFrom > exportTo,
  );

  const monthly = useQuery({
    queryKey: ['monthly', month, year],
    queryFn: () => api.monthlyReport(month, year),
  });

  const { data, error, isLoading } = useQuery({
    queryKey: ['summary'],
    queryFn: () => api.summaryReport(),
  });

  const empty = !isLoading && (data?.totalExpensesRecorded ?? 0) === 0;
  const lifetimeTotal = data?.totalLifeTimeSpent ?? 0;
  const expenseCount = data?.totalExpensesRecorded ?? 0;
  const averagePerExpense =
    expenseCount > 0 ? lifetimeTotal / expenseCount : 0;

  const monthLabel =
    monthly.data?.monthName ?? monthName(month - 1, lang);

  const loadError = monthly.error ?? error;

  async function onDownloadCsv() {
    if (invalidExportRange) return;
    setExportError(null);
    setExportBusy(true);
    try {
      const items = await fetchAllExpensesForExport({
        fromDate: exportFrom || undefined,
        toDate: exportTo || undefined,
      });
      const csv = buildExpensesCsv(items, {
        date: t('expenses.date'),
        category: t('expenses.category'),
        description: t('expenses.description'),
        amount: t('expenses.amount'),
      });
      downloadTextFile(csvFilename(exportFrom, exportTo), csv);
    } catch (err) {
      setExportError(err);
    } finally {
      setExportBusy(false);
    }
  }

  return (
    <div className="stack">
      <QueryError error={loadError ?? exportError} />
      <header className="page-head">
        <h1>{t('reports.title')}</h1>
        <p>{t('reports.subtitle')}</p>
      </header>

      <div className="filter-row">
        <label>
          {t('dashboard.month')}
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          />
        </label>
        <label>
          {t('dashboard.year')}
          <input
            type="number"
            min={2000}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </label>
      </div>

      <section className="panel">
        <h2>{t('reports.monthlySection')}</h2>
        <p className="muted">
          {monthLabel} {year}
        </p>
        <div className="stat-grid">
          <article className="stat stat--kpi">
            <span className="muted">{t('dashboard.thisMonth')}</span>
            <strong>
              {formatMoney(monthly.data?.totalExpenses ?? 0, lang)}
            </strong>
          </article>
          <article className="stat stat--kpi">
            <span className="muted">{t('dashboard.dailyAverage')}</span>
            <strong>
              {formatMoney(monthly.data?.averagePerDay ?? 0, lang)}
            </strong>
          </article>
        </div>
        <h3>{t('dashboard.topCategories')}</h3>
        <ul className="bar-list">
          {(monthly.data?.topCategories ?? []).map((c) => (
            <li key={c.id}>
              <span>{c.name}</span>
              <span>{formatMoney(c.totalAmount, lang)}</span>
            </li>
          ))}
          {!monthly.data?.topCategories?.length ? (
            <li className="muted">{t('dashboard.noSpending')}</li>
          ) : null}
        </ul>
      </section>

      <section className="panel stack-form">
        <h2>{t('reports.exportCsv')}</h2>
        <p className="muted">{t('reports.exportCsvHint')}</p>
        <div className="filter-row">
          <label>
            {t('expenses.fromDate')}
            <input
              type="date"
              value={exportFrom}
              onChange={(e) => setExportFrom(e.target.value)}
            />
          </label>
          <label>
            {t('expenses.toDate')}
            <input
              type="date"
              value={exportTo}
              onChange={(e) => setExportTo(e.target.value)}
            />
          </label>
        </div>
        {invalidExportRange ? (
          <p className="muted" role="status">
            {t('expenses.invalidDateRange')}
          </p>
        ) : null}
        <button
          type="button"
          className="primary-btn"
          disabled={exportBusy || invalidExportRange}
          onClick={() => void onDownloadCsv()}
        >
          {exportBusy ? t('reports.exportingCsv') : t('reports.downloadCsv')}
        </button>
        {exportError && !invalidExportRange ? (
          <p className="error">{getErrorMessage(exportError, t)}</p>
        ) : null}
      </section>

      {empty ? (
        <p className="panel muted">{t('reports.empty')}</p>
      ) : (
        <>
          <h2>{t('reports.lifetimeSection')}</h2>
          <div className="stat-grid">
            <article className="stat stat--kpi">
              <span className="muted">{t('reports.lifetimeSpent')}</span>
              <strong>{formatMoney(lifetimeTotal, lang)}</strong>
            </article>
            <article className="stat stat--kpi">
              <span className="muted">{t('reports.expenseCount')}</span>
              <strong>{expenseCount}</strong>
            </article>
            <article className="stat stat--kpi">
              <span className="muted">{t('reports.averagePerExpense')}</span>
              <strong>{formatMoney(averagePerExpense, lang)}</strong>
            </article>
          </div>

          <section className="panel">
            <h2>{t('reports.topCategoriesAllTime')}</h2>
            <ul className="bar-list">
              {(data?.topSpendingCategories ?? []).map((c) => {
                const share =
                  lifetimeTotal > 0 ? c.totalAmount / lifetimeTotal : 0;
                return (
                  <li key={c.id}>
                    <span>{c.name}</span>
                    <span>
                      {formatMoney(c.totalAmount, lang)}
                      {lifetimeTotal > 0 ? (
                        <span className="muted"> · {formatPercent(share, lang)}</span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
              {!data?.topSpendingCategories?.length ? (
                <li className="muted">{t('dashboard.noSpending')}</li>
              ) : null}
            </ul>
          </section>

          {data?.highestSingleExpense ? (
            <section className="panel">
              <h2>{t('reports.highestExpense')}</h2>
              <p>
                <strong>
                  {formatMoney(data.highestSingleExpense.amount, lang)}
                </strong>
                {data.highestSingleExpense.categoryName
                  ? ` · ${data.highestSingleExpense.categoryName}`
                  : ''}
              </p>
              <p className="muted">
                {formatDate(data.highestSingleExpense.date, lang)}
                {data.highestSingleExpense.description
                  ? ` · ${data.highestSingleExpense.description}`
                  : ''}
              </p>
            </section>
          ) : null}

          <section className="panel">
            <h2>{t('reports.dateRange')}</h2>
            <ul className="bar-list">
              <li>
                <span>{t('reports.firstExpense')}</span>
                <span>{data?.firstExpenseDate ?? '—'}</span>
              </li>
              <li>
                <span>{t('reports.mostRecentExpense')}</span>
                <span>{data?.mostRecentExpenseDate ?? '—'}</span>
              </li>
            </ul>
          </section>
        </>
      )}
    </div>
  );
}