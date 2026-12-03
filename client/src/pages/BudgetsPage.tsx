import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { ConfirmModal } from '../components/ConfirmModal';
import { QueryError } from '../components/QueryError';
import { formatMoney } from '../lib/format';

const now = new Date();

export function BudgetsPage() {
  const qc = useQueryClient();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [limitAmount, setLimitAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: api.getCategories,
  });

  const budgets = useQuery({
    queryKey: ['budgets', month, year],
    queryFn: () => api.getBudgets(month, year),
  });

  const status = useQuery({
    queryKey: ['budget-status', month, year],
    queryFn: () => api.budgetStatus(month, year),
  });

  const createMut = useMutation({
    mutationFn: () =>
      api.createBudget({
        month,
        year,
        limitAmount: Number(limitAmount),
        categoryId: categoryId ? Number(categoryId) : undefined,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['budget-status'] });
      setLimitAmount('');
      setCategoryId('');
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteBudget(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['budget-status'] });
      setPendingDeleteId(null);
    },
  });

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!limitAmount) return;
    createMut.mutate();
  }

  const actionError = createMut.error ?? deleteMut.error;
  const loadError = budgets.error ?? status.error ?? categories.error;

  return (
    <>
    <div className="stack">
      <QueryError error={loadError ?? actionError} />
      <header className="page-head">
        <h1>{t('budgets.title')}</h1>
        <p>{t('budgets.subtitle')}</p>
      </header>

      <div className="filter-row">
        <label>
          {t('budgets.month')}
          <input
            type="number"
            min={1}
            max={12}
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          />
        </label>
        <label>
          {t('budgets.year')}
          <input
            type="number"
            min={2000}
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          />
        </label>
      </div>

      <form className="panel stack-form" onSubmit={onCreate}>
        <h2>{t('budgets.newBudget')}</h2>
        <label>
          {t('budgets.categoryOverall')}
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">{t('budgets.overall')}</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('budgets.limitAmount')}
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={limitAmount}
            onChange={(e) => setLimitAmount(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="primary-btn" disabled={createMut.isPending}>
          {t('actions.saveBudget')}
        </button>
      </form>

      <section className="panel">
        <h2>{t('budgets.status')}</h2>
        <ul className="budget-list">
          {(status.data ?? []).map((b) => (
            <li key={b.budgetId}>
              <div className="budget-head">
                <span>{b.categoryName}</span>
                <span className={b.isOverBudget ? 'over' : ''}>
                  {formatMoney(b.spentAmount, lang)} / {formatMoney(b.limitAmount, lang)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <ul className="data-list">
        {(budgets.data ?? []).map((b) => (
          <li key={b.id}>
            <div>
              <strong>{b.categoryName ?? t('budgets.overall')}</strong>
              <p className="muted">
                {t('budgets.limitMeta', {
                  month: b.month,
                  year: b.year,
                  amount: formatMoney(b.limitAmount, lang),
                })}
              </p>
            </div>
            <button
              type="button"
              className="danger-btn"
              onClick={() => setPendingDeleteId(b.id)}
            >
              {t('actions.delete')}
            </button>
          </li>
        ))}
      </ul>
    </div>

    <ConfirmModal
      open={pendingDeleteId != null}
      onClose={() => setPendingDeleteId(null)}
      onConfirm={() => {
        if (pendingDeleteId != null) deleteMut.mutate(pendingDeleteId);
      }}
      title={t('confirm.deleteTitle')}
      message={t('confirm.message')}
      confirmLabel={
        deleteMut.isPending ? t('actions.deleting') : t('actions.confirmDelete')
      }
      cancelLabel={t('actions.cancel')}
      pending={deleteMut.isPending}
    />
    </>
  );
}