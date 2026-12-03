import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from '../api/client';
import type { AuthResponse } from '../api/types';
import { clearAuth, loadAuth, saveAuth } from './storage';

type AuthState = {
  username: string;
  email: string;
} | null;

type AuthContextValue = {
  user: AuthState;
  signIn: (auth: AuthResponse) => void;
  signOut: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
  ) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const existing = loadAuth();
  const [user, setUser] = useState<AuthState>(
    existing ? { username: existing.username, email: existing.email } : null,
  );

  const signIn = useCallback((auth: AuthResponse) => {
    saveAuth(auth);
    setUser({ username: auth.username, email: auth.email });
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore network errors on logout
    }
    clearAuth();
    setUser(null);
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      const auth = await api.login({ username, password });
      signIn(auth);
    },
    [signIn],
  );

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const auth = await api.register({ username, email, password });
      signIn(auth);
    },
    [signIn],
  );

  const value = useMemo(
    () => ({ user, signIn, signOut, login, register }),
    [user, signIn, signOut, login, register],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}