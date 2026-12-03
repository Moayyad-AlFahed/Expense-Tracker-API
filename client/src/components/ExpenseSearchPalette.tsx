import { useQuery } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Expense } from '../api/types';
import { QueryError } from './QueryError';
import { MaterialIcon } from './MaterialIcon';
import { formatDate, formatMoney } from '../lib/format';
import { useDebouncedValue } from '../lib/useDebouncedValue';

type Props = {
  open: boolean;
  onClose: () => void;
};

function hasBlockingModal(): boolean {
  return Boolean(
    document.querySelector(
      '[role="dialog"][aria-modal="true"]:not(.palette-dialog)',
    ),
  );
}

export function useExpenseSearchShortcut(onToggle: () => void): void {
  useEffect(() => {
    function onKey(e: globalThis.KeyboardEvent) {
      if (!(e.key === 'k' || e.key === 'K')) return;
      if (!e.metaKey && !e.ctrlKey) return;
      if (hasBlockingModal()) return;
      e.preventDefault();
      onToggle();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onToggle]);
}

export function ExpenseSearchPalette({ open, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const navigate = useNavigate();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const debouncedQuery = useDebouncedValue(query.trim(), 300);

  const search = useQuery({
    queryKey: ['expense-search', debouncedQuery],
    queryFn: () =>
      api.getExpenses({
        search: debouncedQuery,
        pageNumber: 1,
        pageSize: 8,
        sortBy: 'date',
        isDecending: true,
      }),
    enabled: open && debouncedQuery.length > 0,
  });

  const items = search.data?.items ?? [];

  useEffect(() => {
    if (!open) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const id = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [debouncedQuery, items.length]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const selectExpense = useCallback(
    (expense: Expense) => {
      onClose();
      navigate(
        `/expenses?q=${encodeURIComponent(debouncedQuery || query.trim())}&open=${expense.id}`,
      );
    },
    [onClose, navigate, debouncedQuery, query],
  );

  function onInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, Math.max(0, items.length - 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      selectExpense(items[activeIndex]);
    }
  }

  if (!open) return null;

  return (
    <div
      className="modal-root"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="modal-dialog panel palette-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-dialog__head">
          <h2 id={titleId}>{t('searchPalette.title')}</h2>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('actions.cancel')}
            onClick={onClose}
          >
            <MaterialIcon name="close" />
          </button>
        </div>
        <div className="palette-search" role="search">
          <MaterialIcon name="search" className="palette-search__icon" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder={t('searchPalette.placeholder')}
            autoComplete="off"
            enterKeyHint="go"
          />
        </div>
        <QueryError error={search.error} />
        <div className="palette-results" role="listbox" aria-label={t('searchPalette.title')}>
          {!debouncedQuery ? (
            <p className="muted palette-results__hint">{t('searchPalette.hint')}</p>
          ) : search.isFetching && !items.length ? (
            <p className="muted palette-results__hint">{t('common.loading')}</p>
          ) : !items.length ? (
            <p className="muted palette-results__hint">{t('searchPalette.noResults')}</p>
          ) : (
            <ul className="palette-list">
              {items.map((e, index) => (
                <li key={e.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`palette-list__item${index === activeIndex ? ' palette-list__item--active' : ''}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectExpense(e)}
                  >
                    <span className="palette-list__primary">
                      {e.description?.trim() ? e.description : '—'}
                    </span>
                    <span className="palette-list__meta muted">
                      {e.categoryName ?? '—'} · {formatDate(e.date, lang)} ·{' '}
                      <strong>{formatMoney(e.amount, lang)}</strong>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}