import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { healthDatabaseDetail } from '../lib/healthI18n';

type Props = {
  compact?: boolean;
};

export function SystemHealth({ compact }: Props) {
  const { t, i18n } = useTranslation();
  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['health'],
    queryFn: () => api.health(),
    refetchInterval: 30_000,
    retry: 1,
    staleTime: 15_000,
  });

  const variant =
    isLoading && !data
      ? 'checking'
      : isError || !data
        ? 'offline'
        : data.status === 'healthy'
          ? 'ok'
          : 'bad';

  const label =
    variant === 'checking'
      ? t('health.checking')
      : variant === 'offline'
        ? t('health.offline')
        : variant === 'bad'
          ? t('health.degraded')
          : t('health.ok');

  const dbDetail =
    data?.checks?.database?.status === 'unhealthy'
      ? healthDatabaseDetail(data.checks.database.description, t)
      : null;

  const title = dbDetail
    ? `${label} — ${t('health.database')}: ${dbDetail}`
    : label;

  return (
    <div
      className={`stitch-sync stitch-sync--${variant}${compact ? ' stitch-sync--compact' : ''}`}
      title={title}
      role="status"
      aria-live="polite"
      aria-label={title}
      lang={i18n.language === 'ar' ? 'ar' : 'en'}
    >
      <span className={`stitch-sync__dot stitch-sync__dot--${variant}`} aria-hidden />
      <span className="stitch-sync__label">{label}</span>
      {isFetching && variant !== 'checking' ? (
        <span className="stitch-sync__refresh" aria-hidden>
          …
        </span>
      ) : null}
    </div>
  );
}