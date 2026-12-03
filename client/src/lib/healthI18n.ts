import type { TFunction } from 'i18next';

const DETAIL_CODES = new Set([
  'database_cannot_connect',
  'database_unreachable',
]);

const LEGACY_DETAIL_MAP: Record<string, string> = {
  'cannot open database connection.': 'database_cannot_connect',
  'database unreachable.': 'database_unreachable',
};

export function healthDatabaseDetail(
  description: string | undefined | null,
  t: TFunction,
): string {
  if (!description?.trim()) return t('health.degraded');

  const trimmed = description.trim();
  const normalized = trimmed.toLowerCase();
  const code = DETAIL_CODES.has(trimmed)
    ? trimmed
    : LEGACY_DETAIL_MAP[normalized] ?? trimmed;

  if (DETAIL_CODES.has(code)) {
    return t(`health.${code}`);
  }

  return trimmed;
}