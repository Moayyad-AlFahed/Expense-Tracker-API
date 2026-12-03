import {
  clearAuth,
  getAccessToken,
  getRefreshToken,
  saveAuth,
} from '../auth/storage';
import type {
  AuthResponse,
  Budget,
  BudgetStatus,
  Category,
  Expense,
  HealthReport,
  MonthlyReport,
  PagedExpenses,
  SummaryReport,
} from './types';
import { ApiError, parseApiError } from './errors';

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5090';

async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;

  const res = await fetch(`${baseUrl}/api/Account/Refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });

  if (!res.ok) {
    clearAuth();
    return false;
  }

  const data = (await res.json()) as AuthResponse;
  saveAuth({
    username: data.username,
    email: data.email,
    token: data.token,
    refreshToken: data.refreshToken,
    accessTokenExpiresUtc: data.accessTokenExpiresUtc,
  });
  return true;
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${baseUrl}${path}`, { ...init, headers });
  } catch {
    throw parseApiError(0, '');
  }

  if (res.status === 401 && retry && path !== '/api/Account/Login') {
    const ok = await refreshTokens();
    if (ok) return request<T>(path, init, false);
    throw new ApiError('', 'session_expired', {
      status: 401,
      fromBackend: false,
    });
  }

  if (res.status === 204) return undefined as T;

  if (!res.ok) {
    const text = await res.text();
    throw parseApiError(res.status, text);
  }

  return (await res.json()) as T;
}

async function fetchHealth(): Promise<HealthReport> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/api/health`);
  } catch {
    throw parseApiError(0, '');
  }
  const text = await res.text();
  if (!res.ok) {
    throw parseApiError(res.status, text);
  }
  if (!text) throw parseApiError(res.status, '');
  try {
    return JSON.parse(text) as HealthReport;
  } catch {
    throw parseApiError(res.status, text);
  }
}

export const api = {
  health: fetchHealth,

  register: (body: { username: string; email: string; password: string }) =>
    request<AuthResponse>('/api/Account/Register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { username: string; password: string }) =>
    request<AuthResponse>('/api/Account/Login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  logout: () => request<void>('/api/Account/Logout', { method: 'POST' }),

  updateProfile: (body: {
    username?: string;
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }) =>
    request<AuthResponse>('/api/Account/UpdateProfile', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  getCategories: () => request<Category[]>('/api/Category'),

  createCategory: (name: string) =>
    request<Category>('/api/Category', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),

  updateCategory: (id: number, name: string) =>
    request<Category>(`/api/Category/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ name }),
    }),

  deleteCategory: (id: number) =>
    request<void>(`/api/Category/${id}`, { method: 'DELETE' }),

  getExpense: (id: number) => request<Expense>(`/api/Expense/${id}`),

  getExpenses: (
    params: Record<string, string | number | boolean | undefined>,
  ) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 0) qs.set(k, String(v));
    });
    const query = qs.toString();
    return request<PagedExpenses>(`/api/Expense${query ? `?${query}` : ''}`);
  },

  createExpense: (
    categoryId: number,
    body: { amount: number; description?: string; date?: string },
  ) =>
    request<Expense>(`/api/Expense/${categoryId}`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateExpense: (
    id: number,
    body: {
      amount: number;
      description?: string;
      categoryId: number;
      date?: string;
    },
  ) =>
    request<Expense>(`/api/Expense/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteExpense: (id: number) =>
    request<void>(`/api/Expense/${id}`, { method: 'DELETE' }),

  monthlyReport: (month: number, year: number) =>
    request<MonthlyReport>(
      `/api/Report/MonthlyReport?month=${month}&year=${year}`,
    ),

  summaryReport: () => request<SummaryReport>('/api/Report/SummaryReport'),

  getBudgets: (month?: number, year?: number) => {
    const qs = new URLSearchParams();
    if (month) qs.set('month', String(month));
    if (year) qs.set('year', String(year));
    const q = qs.toString();
    return request<Budget[]>(`/api/Budget${q ? `?${q}` : ''}`);
  },

  createBudget: (body: {
    categoryId?: number;
    month: number;
    year: number;
    limitAmount: number;
  }) =>
    request<Budget>('/api/Budget', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateBudget: (id: number, limitAmount: number) =>
    request<Budget>(`/api/Budget/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ limitAmount }),
    }),

  deleteBudget: (id: number) =>
    request<void>(`/api/Budget/${id}`, { method: 'DELETE' }),

  budgetStatus: (month: number, year: number) =>
    request<BudgetStatus[]>(`/api/Budget/Status?month=${month}&year=${year}`),
};