import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { ConfirmModal } from '../components/ConfirmModal';
import { QueryError } from '../components/QueryError';
import { formatMoney } from '../lib/format';

export function CategoriesPage() {
  const qc = useQueryClient();
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'ar' ? 'ar' : 'en';
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  const { data = [], isLoading, error: fetchError } = useQuery({
    queryKey: ['categories'],
    queryFn: api.getCategories,
  });

  const createMut = useMutation({
    mutationFn: (n: string) => api.createCategory(n),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      setName('');
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, n }: { id: number; n: string }) => api.updateCategory(id, n),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      setEditing(null);
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteCategory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      setPendingDeleteId(null);
    },
  });

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    createMut.mutate(name.trim());
  }

  const actionError = createMut.error ?? updateMut.error ?? deleteMut.error;

  return (
    <>
    <div className="stack">
      <QueryError error={fetchError ?? actionError} />
      <header className="page-head">
        <h1>{t('categories.title')}</h1>
        <p>{t('categories.subtitle')}</p>
      </header>

      <form className="inline-form" onSubmit={onCreate}>
        <input
          placeholder={t('categories.newCategory')}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" className="primary-btn">
          {t('actions.add')}
        </button>
      </form>

      {isLoading ? <p>{t('categories.loading')}</p> : null}

      <ul className="data-list">
        {data.map((c) => (
          <li key={c.id}>
            {editing === c.id ? (
              <form
                className="inline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  updateMut.mutate({ id: c.id, n: editName });
                }}
              >
                <input value={editName} onChange={(e) => setEditName(e.target.value)} />
                <button type="submit" className="primary-btn">
                  {t('actions.save')}
                </button>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => setEditing(null)}
                >
                  {t('actions.cancel')}
                </button>
              </form>
            ) : (
              <>
                <div>
                  <strong>{c.name}</strong>
                  <p className="muted">
                    {t('categories.total', { amount: formatMoney(c.totalAmount, lang) })}
                  </p>
                </div>
                <div className="row-actions">
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => {
                      setEditing(c.id);
                      setEditName(c.name);
                    }}
                  >
                    {t('actions.edit')}
                  </button>
                  <button
                    type="button"
                    className="danger-btn"
                    onClick={() => setPendingDeleteId(c.id)}
                  >
                    {t('actions.delete')}
                  </button>
                </div>
              </>
            )}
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