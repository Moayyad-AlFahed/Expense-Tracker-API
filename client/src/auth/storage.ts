import type { AuthResponse } from '../api/types';

const KEYS = {
  access: 'et_access',
  refresh: 'et_refresh',
  expires: 'et_expires',
  user: 'et_user',
} as const;

export function loadAuth(): AuthResponse | null {
  const token = sessionStorage.getItem(KEYS.access);
  const refreshToken = sessionStorage.getItem(KEYS.refresh);
  const raw = sessionStorage.getItem(KEYS.user);
  if (!token || !refreshToken || !raw) return null;
  const parsed = JSON.parse(raw) as { username: string; email: string };
  return {
    ...parsed,
    token,
    refreshToken,
    accessTokenExpiresUtc: sessionStorage.getItem(KEYS.expires) ?? '',
  };
}

export function saveAuth(auth: AuthResponse) {
  sessionStorage.setItem(KEYS.access, auth.token);
  sessionStorage.setItem(KEYS.refresh, auth.refreshToken);
  sessionStorage.setItem(KEYS.expires, auth.accessTokenExpiresUtc);
  sessionStorage.setItem(
    KEYS.user,
    JSON.stringify({ username: auth.username, email: auth.email }),
  );
}

export function clearAuth() {
  Object.values(KEYS).forEach((k) => sessionStorage.removeItem(k));
}

export function getAccessToken() {
  return sessionStorage.getItem(KEYS.access);
}

export function getRefreshToken() {
  return sessionStorage.getItem(KEYS.refresh);
}