import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { QueryError } from '../components/QueryError';
import { MaterialIcon } from '../components/MaterialIcon';
import { formatMoney, monthName } from '../lib/format';
import { formatDelta, previousMonthYear } from '../lib/monthPeriod';

const now = new Date();

export function DashboardPage() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const prev = previousMonthYear(month, year);

  const monthly = useQuery({
    queryKey: ['monthly', month, year],
    queryFn: () => api.monthlyReport(month, year),
  });

  const monthlyPrev = useQuery({
    queryKey: ['monthly', prev.month, prev.year],
    queryFn: () => api.monthlyReport(prev.month, prev.year),
  });

  const summary = useQuery({
    queryKey: ['summary'],
    queryFn: () => api.summaryReport(),
  });

  const budgetStatus = useQuery({
    queryKey: ['budget-status', month, year],
    queryFn: () => api.budgetStatus(month, year),
  });

  const monthLabel =
    monthly.data?.monthName ?? monthName(month - 1, lang);

  const deltaLabels = {
    noPrior: t('dashboard.deltaNoPrior'),
    up: t('dashboard.deltaUp'),
    down: t('dashboard.deltaDown'),
    flat: t('dashboard.deltaFlat'),
  };

  const totalDelta = formatDelta(
    monthly.data?.totalExpenses ?? 0,
    monthlyPrev.data?.totalExpenses ?? 0,
    (n) => formatMoney(n, lang),
    deltaLabels,
  );

  const avgDelta = formatDelta(
    monthly.data?.averagePerDay ?? 0,
    monthlyPrev.data?.averagePerDay ?? 0,
    (n) => formatMoney(n, lang),
    deltaLabels,
  );

  const loadError =
    monthly.error ?? monthlyPrev.error ?? summary.error ?? budgetStatus.error;

  return (
    <div className="stack">
      <QueryError error={loadError} />
      <header className="page-head">
        <h1>{t('dashboard.title')}</h1>
        <p>
          {monthLabel} {year}
        </p>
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

      <div className="stat-grid">
        <article className="stat stat--kpi">
          <div className="stat__head">
            <span>{t('dashboard.thisMonth')}</span>
            <span className="stat__icon" aria-hidden>
              <MaterialIcon name="shopping_bag" />
            </span>
          </div>
          <strong>{formatMoney(monthly.data?.totalExpenses ?? 0, lang)}</strong>
          <p className="muted stat__compare">{t('dashboard.vsLastMonth')}: {totalDelta}</p>
        </article>
        <article className="stat stat--kpi">
          <div className="stat__head">
            <span>{t('dashboard.dailyAverage')}</span>
            <span className="stat__icon stat__icon--green" aria-hidden>
              <MaterialIcon name="payments" />
            </span>
          </div>
          <strong>{formatMoney(monthly.data?.averagePerDay ?? 0, lang)}</strong>
          <p className="muted stat__compare">{t('dashboard.vsLastMonth')}: {avgDelta}</p>
        </article>
        <article className="stat stat--kpi">
          <div className="stat__head">
            <span>{t('dashboard.lifetimeSpent')}</span>
            <span className="stat__icon stat__icon--violet" aria-hidden>
              <MaterialIcon name="savings" />
            </span>
          </div>
          <strong>{formatMoney(summary.data?.totalLifeTimeSpent ?? 0, lang)}</strong>
        </article>
      </div>

      <section className="panel">
        <h2>{t('dashboard.topCategories')}</h2>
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

      <section className="panel">
        <h2>{t('dashboard.budgetProgress')}</h2>
        <ul className="budget-list">
          {(budgetStatus.data ?? []).map((b) => {
            const pct = b.limitAmount
              ? Math.min(100, (b.spentAmount / b.limitAmount) * 100)
              : 0;
            return (
              <li key={b.budgetId ?? `${b.categoryId}-${b.month}`}>
                <div className="budget-head">
                  <span>{b.categoryName ?? t('dashboard.overall')}</span>
                  <span className={b.isOverBudget ? 'over' : ''}>
                    {formatMoney(b.spentAmount, lang)} / {formatMoney(b.limitAmount, lang)}
                  </span>
                </div>
                <div className="meter">
                  <div className="meter-fill" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
          {!budgetStatus.data?.length ? (
            <li className="muted">{t('dashboard.setBudgets')}</li>
          ) : null}
        </ul>
      </section>
    </div>
  );
}