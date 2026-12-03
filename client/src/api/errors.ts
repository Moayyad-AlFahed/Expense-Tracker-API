export type ApiErrorCode =
  | 'database_timeout'
  | 'database_unavailable'
  | 'database_login_failed'
  | 'database_error'
  | 'server_error'
  | 'invalid_credentials'
  | 'session_expired'
  | 'network'
  | 'unknown';

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status?: number;
  readonly detail?: string;
  readonly fromBackend: boolean;
  readonly identityCode?: string;

  constructor(
    message: string,
    code: ApiErrorCode,
    options?: {
      status?: number;
      detail?: string;
      cause?: unknown;
      fromBackend?: boolean;
      identityCode?: string;
    },
  ) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = options?.status;
    this.detail = options?.detail;
    this.fromBackend = options?.fromBackend ?? false;
    this.identityCode = options?.identityCode;
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

type ErrorBody = {
  message?: string;
  code?: string;
  detail?: string;
  title?: string;
  errors?: Record<string, string[]> | Array<{ description?: string; code?: string }>;
};

const BACKEND_TEXT_TO_API_KEY: Record<string, string> = {
  'invalid refresh token': 'invalid_refresh_token',
  'category not found': 'category_not_found',
  'cannot delete a category with existing expenses': 'category_has_expenses',
  'current password is required to change password': 'current_password_required',
  'month must be between 1 and 12': 'month_range',
  'month number must be between 1 and 12': 'month_range',
  'month number must be between 0 and 12': 'month_filter_range',
  'a budget for this period already exists.': 'budget_period_exists',
  'a budget for this period already exists': 'budget_period_exists',
};

const IDENTITY_ASP_NET_TO_KEY: Record<string, string> = {
  duplicateusername: 'duplicate_username',
  duplicateemail: 'duplicate_email',
  passwordtooshort: 'password_too_short',
  passwordrequiresupper: 'password_requires_upper',
  passwordrequireslower: 'password_requires_lower',
  passwordrequiresdigit: 'password_requires_digit',
  passwordmismatch: 'password_mismatch',
  invalidtoken: 'invalid_token',
};

function normalizeMsg(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

function isTechnicalDump(text: string): boolean {
  return (
    text.includes('SqlException') ||
    text.includes('Connection Timeout Expired') ||
    text.includes('Microsoft.EntityFrameworkCore') ||
    text.includes('DeveloperExceptionPage') ||
    text.includes('<!DOCTYPE') ||
    text.length > 600
  );
}

function flattenValidationErrors(errors: Record<string, string[]>): string[] {
  return Object.values(errors).flat().filter(Boolean);
}

function flattenIdentityErrors(
  errors: Array<{ description?: string; code?: string }>,
): { text: string; identityCode?: string } {
  const first = errors[0];
  const text = errors
    .map((e) => e.description?.trim() || e.code?.trim())
    .filter(Boolean)
    .join(' ');
  return {
    text,
    identityCode: first?.code?.replace(/\s/g, '') || undefined,
  };
}

function extractFromJson(
  parsed: unknown,
): { message: string; code?: string; detail?: string; identityCode?: string } | null {
  if (typeof parsed === 'string' && parsed.trim()) {
    return { message: parsed.trim() };
  }

  if (!parsed || typeof parsed !== 'object') return null;

  const body = parsed as ErrorBody;

  if (body.message?.trim()) {
    return {
      message: body.message.trim(),
      code: body.code,
      detail: body.detail,
    };
  }

  if (body.detail?.trim()) {
    return {
      message: body.detail.trim(),
      code: body.code,
      detail: body.detail,
    };
  }

  if (body.errors) {
    if (Array.isArray(body.errors)) {
      const { text, identityCode } = flattenIdentityErrors(body.errors);
      if (text) {
        return { message: text, code: body.code, identityCode };
      }
    } else if (body.title) {
      const parts = flattenValidationErrors(body.errors);
      if (parts.length) {
        return { message: parts.join(' '), code: body.code };
      }
      return { message: body.title, code: body.code };
    }
  }

  return null;
}

export function parseApiError(status: number, raw: string): ApiError {
  const trimmed = raw.trim();

  if (status === 0 || trimmed === '') {
    return new ApiError('', 'network', { status, fromBackend: false });
  }

  if (isTechnicalDump(trimmed)) {
    return new ApiError('', 'database_timeout', {
      status,
      detail: trimmed.slice(0, 200),
      fromBackend: true,
    });
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    const extracted = extractFromJson(parsed);
    if (extracted) {
      return new ApiError(extracted.message, normalizeCode(extracted.code, status), {
        status,
        detail: extracted.detail,
        fromBackend: true,
        identityCode: extracted.identityCode,
      });
    }
  } catch {
    /* plain text */
  }

  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      const unquoted = JSON.parse(trimmed) as string;
      if (typeof unquoted === 'string' && unquoted.trim()) {
        return new ApiError(unquoted.trim(), codeFromStatus(status), {
          status,
          fromBackend: true,
        });
      }
    } catch {
      /* ignore */
    }
  }

  if (trimmed && !trimmed.startsWith('{')) {
    return new ApiError(trimmed, codeFromStatus(status), {
      status,
      fromBackend: true,
    });
  }

  return new ApiError('', codeFromStatus(status), { status, fromBackend: false });
}

function codeFromStatus(status: number): ApiErrorCode {
  if (status === 401) return 'invalid_credentials';
  if (status === 503) return 'database_unavailable';
  if (status >= 500) return 'server_error';
  return 'unknown';
}

function normalizeCode(code: string | undefined, status: number): ApiErrorCode {
  switch (code) {
    case 'database_timeout':
    case 'database_unavailable':
    case 'database_login_failed':
    case 'database_error':
    case 'server_error':
    case 'invalid_credentials':
      return code;
    default:
      return codeFromStatus(status);
  }
}

function translateKey(t: (key: string) => string, key: string): string | null {
  const value = t(key);
  return value === key ? null : value;
}

function resolveIdentityKey(err: ApiError): string | null {
  if (err.identityCode) {
    const k = IDENTITY_ASP_NET_TO_KEY[err.identityCode.toLowerCase()];
    if (k) return `errors.identity.${k}`;
  }
  const msg = normalizeMsg(err.message);
  if (msg.includes('already taken')) return 'errors.identity.duplicate_username';
  if (msg.includes('already registered') || msg.includes('is already')) {
    return 'errors.identity.duplicate_email';
  }
  if (msg.includes('at least') && msg.includes('characters')) {
    return 'errors.identity.password_too_short';
  }
  if (msg.includes('uppercase')) return 'errors.identity.password_requires_upper';
  if (msg.includes('lowercase')) return 'errors.identity.password_requires_lower';
  if (msg.includes('digit') || msg.includes('non alphanumeric')) {
    return 'errors.identity.password_requires_digit';
  }
  if (msg.includes('incorrect password')) return 'errors.identity.password_mismatch';
  return null;
}

function resolveApiMessageKey(err: ApiError): string | null {
  const msg = normalizeMsg(err.message);
  const apiKey = BACKEND_TEXT_TO_API_KEY[msg];
  if (apiKey) return `errors.api.${apiKey}`;

  if (msg.includes('one or more validation errors')) {
    return 'errors.api.validation_failed';
  }

  return null;
}

/**
 * Always returns text in the active UI language when a mapping exists.
 */
export function getErrorMessage(
  err: unknown,
  t: (key: string) => string,
): string {
  if (err instanceof ApiError) {
    const byCode = translateKey(t, `errors.${err.code}`);
    if (byCode && err.code !== 'unknown') return byCode;

    const byIdentity = resolveIdentityKey(err);
    if (byIdentity) {
      const tr = translateKey(t, byIdentity);
      if (tr) return tr;
    }

    const byApi = resolveApiMessageKey(err);
    if (byApi) {
      const tr = translateKey(t, byApi);
      if (tr) return tr;
    }

    if (err.code === 'unknown' && err.status === 401) {
      const tr = translateKey(t, 'errors.unauthorized');
      if (tr) return tr;
    }

    if (err.code === 'unknown') {
      const identityDefault = translateKey(t, 'errors.identity.default');
      if (err.identityCode && identityDefault) return identityDefault;
    }

    return translateKey(t, 'errors.unknown') ?? t('errors.unknown');
  }

  if (err instanceof TypeError && err.message.includes('fetch')) {
    return translateKey(t, 'errors.network') ?? t('errors.network');
  }

  if (err instanceof Error && err.message.trim() && !isTechnicalDump(err.message)) {
    const fake = new ApiError(err.message, 'unknown', { fromBackend: true });
    const byApi = resolveApiMessageKey(fake);
    if (byApi) {
      const tr = translateKey(t, byApi);
      if (tr) return tr;
    }
  }

  return translateKey(t, 'errors.unknown') ?? t('errors.unknown');
}