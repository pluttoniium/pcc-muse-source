import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { PublicUser } from '@pcc/api-types';
import { fetchMe, logout as logoutRequest } from '../lib/api';

interface AuthState {
  user: PublicUser | null;
  loading: boolean;
  error: string;
  retry: () => void;
  setUser: (user: PublicUser | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const SESSION_CHECK_TIMEOUT_MS = 10000;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), SESSION_CHECK_TIMEOUT_MS);

    setLoading(true);
    setError('');

    fetchMe(controller.signal)
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setUser(null);
        if (caught instanceof Error && caught.name === 'AbortError') {
          setError('مهلت بررسی نشست به پایان رسید. اتصال سرور را بررسی و دوباره تلاش کن.');
        } else if (!(caught instanceof Error) || !caught.message.includes('Authentication')) {
          setError(caught instanceof Error ? caught.message : 'بررسی نشست انجام نشد.');
        }
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  useEffect(() => {
    const clear = () => setUser(null);
    window.addEventListener('pcc:unauthorized', clear);
    return () => window.removeEventListener('pcc:unauthorized', clear);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setUser(null);
    }
  }, []);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const value = useMemo(
    () => ({ user, loading, error, retry, setUser, logout }),
    [user, loading, error, retry, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
