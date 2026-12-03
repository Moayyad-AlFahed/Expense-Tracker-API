import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Expense } from '../api/types';
import { ConfirmModal } from '../components/ConfirmModal';
import { MaterialIcon } from '../components/MaterialIcon';
import { Modal } from '../components/Modal';
import { QueryError } from '../components/QueryError';
import { formatDate, formatMoney, monthName } from '../lib/format';
import {
  validateExpenseForm,
  type ExpenseFieldErrors,
  type ExpenseFieldKey,
} from '../lib/validateExpenseForm';

type FormMode = 'closed' | 'create' | 'edit';

function toDateInputValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

function fieldClass(invalid: boolean): string {
  return invalid ? 'field--invalid' : '';
}

export function ExpensesPage() {
  const qc = useQueryClient();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') ?? '';
  const openParam = searchParams.get('open');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [search, setSearch] = useState(qParam);
  const [categoryName, setCategoryName] = useState('');
  const [monthNumber, setMonthNumber] = useState(0);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const invalidDateRange = Boolean(
    fromDate && toDate && fromDate > toDate,
  );

  const [formMode, setFormMode] = useState<FormMode>('closed');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ExpenseFieldErrors>({});
  const [showFormWarning, setShowFormWarning] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: api.getCategories,
  });

  useEffect(() => {
    setSearch(qParam);
    setPage(1);
  }, [qParam]);

  const expenses = useQuery({
    queryKey: ['expenses', page, search, categoryName, monthNumber, fromDate, toDate],
    queryFn: () =>
      api.getExpenses({
        pageNumber: page,
        pageSize,
        search: search || undefined,
        categoryName: categoryName || undefined,
        monthNumber: monthNumber || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        sortBy: 'date',
        isDecending: true,
      }),
    enabled: !invalidDateRange,
  });

  function clearFieldError(key: ExpenseFieldKey) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setShowFormWarning(false);
  }

  function resetForm() {
    setAmount('');
    setDescription('');
    setDate('');
    setCategoryId('');
    setEditingId(null);
    setFieldErrors({});
    setShowFormWarning(false);
    setFormMode('closed');
  }

  function openCreate() {
    resetForm();
    setFormMode('create');
  }

  function openEdit(expense: Expense) {
    setEditingId(expense.id);
    setAmount(String(expense.amount));
    setDescription(expense.description ?? '');
    setDate(toDateInputValue(expense.date));
    setCategoryId(String(expense.categoryId));
    setFieldErrors({});
    setShowFormWarning(false);
    setFormMode('edit');
  }

  useEffect(() => {
    const openId = openParam ? Number(openParam) : NaN;
    if (!Number.isFinite(openId) || openId <= 0) return;

    let cancelled = false;
    void (async () => {
      try {
        const expense = await api.getExpense(openId);
        if (!cancelled) openEdit(expense);
      } catch {
        /* load errors surface on next fetch if needed */
      }
      if (!cancelled) {
        const next = new URLSearchParams(searchParams);
        next.delete('open');
        setSearchParams(next, { replace: true });
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- open once per URL `open`
  }, [openParam]);

  const saveMut = useMutation({
    mutationFn: async () => {
      const body = {
        amount: Number(amount),
        description: description.trim(),
        date: new Date(date).toISOString(),
      };
      if (formMode === 'edit' && editingId != null) {
        return api.updateExpense(editingId, {
          ...body,
          categoryId: Number(categoryId),
        });
      }
      return api.createExpense(Number(categoryId), body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
      qc.invalidateQueries({ queryKey: ['monthly'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      resetForm();
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteExpense(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      qc.invalidateQueries({ queryKey: ['summary'] });
      qc.invalidateQueries({ queryKey: ['monthly'] });
      qc.invalidateQueries({ queryKey: ['categories'] });
      setPendingDeleteId(null);
    },
  });

  function onSave(e: FormEvent) {
    e.preventDefault();
    const errors = validateExpenseForm(
      { categoryId, amount, date, description },
      {
        required: t('validation.required'),
        amountMin: t('validation.amountMin'),
      },
    );
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setShowFormWarning(true);
      return;
    }
    setShowFormWarning(false);
    saveMut.mutate();
  }

  const totalPages = Math.max(
    1,
    Math.ceil((expenses.data?.totalCount ?? 0) / pageSize),
  );

  const rows = expenses.data?.items ?? [];
  const actionError = saveMut.error ?? deleteMut.error;
  const loadError = expenses.error ?? categories.error;
  const formOpen = formMode !== 'closed';
  const formTitle =
    formMode === 'edit' ? t('expenses.editExpense') : t('expenses.addExpense');

  return (
    <>
      <div className="stack">
        <QueryError error={loadError ?? actionError} />
        <header className="page-head page-head--toolbar">
          <div>
            <h1>{t('expenses.title')}</h1>
            <p>{t('expenses.subtitle')}</p>
          </div>
          <button
            type="button"
            className="icon-btn icon-btn--accent"
            aria-label={t('expenses.addExpense')}
            onClick={openCreate}
          >
            <MaterialIcon name="add" />
          </button>
        </header>

        <section className="filter-row">
          <input
            type="search"
            placeholder={t('expenses.searchPlaceholder')}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <input
            placeholder={t('expenses.filterCategory')}
            value={categoryName}
            onChange={(e) => {
              setCategoryName(e.target.value);
              setPage(1);
            }}
          />
          <select
            value={monthNumber}
            onChange={(e) => {
              setMonthNumber(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={0}>{t('expenses.allMonths')}</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {monthName(i, lang)}
              </option>
            ))}
          </select>
          <label>
            {t('expenses.fromDate')}
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            {t('expenses.toDate')}
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </section>
        {invalidDateRange ? (
          <p className="panel muted" role="status">
            {t('expenses.invalidDateRange')}
          </p>
        ) : null}

        <div className="panel ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th scope="col">{t('expenses.date')}</th>
                <th scope="col">{t('expenses.category')}</th>
                <th scope="col">{t('expenses.description')}</th>
                <th scope="col" className="ledger-table__num">
                  {t('expenses.amount')}
                </th>
                <th scope="col" className="ledger-table__actions-col">
                  <span className="sr-only">{t('expenses.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="ledger-table__empty muted">
                    {t('expenses.empty')}
                  </td>
                </tr>
              ) : (
                rows.map((e: Expense) => (
                  <tr key={e.id}>
                    <td>{formatDate(e.date, lang)}</td>
                    <td>{e.categoryName}</td>
                    <td className="ledger-table__desc">
                      {e.description?.trim() ? e.description : '—'}
                    </td>
                    <td className="ledger-table__num">
                      <strong>{formatMoney(e.amount, lang)}</strong>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={t('actions.edit')}
                          onClick={() => openEdit(e)}
                        >
                          <MaterialIcon name="edit" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn--danger"
                          aria-label={t('actions.delete')}
                          disabled={deleteMut.isPending}
                          onClick={() => setPendingDeleteId(e.id)}
                        >
                          <MaterialIcon name="delete" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <button
            type="button"
            className="icon-btn"
            disabled={page <= 1}
            aria-label={t('actions.previous')}
            onClick={() => setPage((p) => p - 1)}
          >
            <MaterialIcon name="chevron_left" />
          </button>
          <span>
            {t('expenses.pageOf', {
              page,
              total: totalPages,
              count: expenses.data?.totalCount ?? 0,
            })}
          </span>
          <button
            type="button"
            className="icon-btn"
            disabled={page >= totalPages}
            aria-label={t('actions.next')}
            onClick={() => setPage((p) => p + 1)}
          >
            <MaterialIcon name="chevron_right" />
          </button>
        </div>
      </div>

      <Modal
        open={formOpen}
        onClose={resetForm}
        title={formTitle}
        closeLabel={t('actions.cancel')}
      >
        <form className="stack-form expense-form" onSubmit={onSave} noValidate>
          {showFormWarning ? (
            <div className="form-banner--warning" role="alert">
              <MaterialIcon name="warning" />
              <span>{t('validation.formIncomplete')}</span>
            </div>
          ) : null}
          <div className="form-grid">
            <label className={fieldClass(Boolean(fieldErrors.categoryId))}>
              {t('expenses.category')}
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  clearFieldError('categoryId');
                }}
                required
                aria-invalid={Boolean(fieldErrors.categoryId)}
              >
                <option value="">{t('expenses.selectCategory')}</option>
                {(categories.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId ? (
                <span className="field-warning">{fieldErrors.categoryId}</span>
              ) : null}
            </label>
            <label className={fieldClass(Boolean(fieldErrors.amount))}>
              {t('expenses.amount')}
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  clearFieldError('amount');
                }}
                required
                aria-invalid={Boolean(fieldErrors.amount)}
              />
              {fieldErrors.amount ? (
                <span className="field-warning">{fieldErrors.amount}</span>
              ) : null}
            </label>
            <label className={fieldClass(Boolean(fieldErrors.date))}>
              {t('expenses.date')}
              <input
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  clearFieldError('date');
                }}
                required
                aria-invalid={Boolean(fieldErrors.date)}
              />
              {fieldErrors.date ? (
                <span className="field-warning">{fieldErrors.date}</span>
              ) : null}
            </label>
            <label
              className={`span-2 ${fieldClass(Boolean(fieldErrors.description))}`}
            >
              {t('expenses.description')}
              <input
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearFieldError('description');
                }}
                required
                aria-invalid={Boolean(fieldErrors.description)}
              />
              {fieldErrors.description ? (
                <span className="field-warning">{fieldErrors.description}</span>
              ) : null}
            </label>
          </div>
          <div className="expense-form__actions">
            <button
              type="submit"
              className="icon-btn icon-btn--accent"
              disabled={saveMut.isPending}
              aria-label={t('actions.saveExpense')}
            >
              <MaterialIcon name="check" />
            </button>
          </div>
        </form>
      </Modal>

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