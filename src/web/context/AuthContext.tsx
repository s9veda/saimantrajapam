import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { loadToken, setToken } from '@saicommons/drawer';
import { SaiCommonsApiError, saicommonsApi, setSaiCommonsToken } from '@/services/saicommons';
import type { SaiCommonsUser } from '@/types';

interface AuthContextType {
  user: SaiCommonsUser | null;
  loading: boolean;
  completeSharedSignIn: (user: SaiCommonsUser, token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SaiCommonsUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const token = await loadToken();
        setSaiCommonsToken(token);
        if (token) {
          const session = await saicommonsApi.session();
          if (active) setUser(session.user);
        }
      } catch (error) {
        if (error instanceof SaiCommonsApiError && error.status === 401) {
          setSaiCommonsToken(null);
          await setToken(null);
          if (active) setUser(null);
        } else {
          console.error('Sai Commons session restore failed', error instanceof Error ? error.message : error);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

  const completeSharedSignIn = useCallback<AuthContextType['completeSharedSignIn']>(async (user, token) => {
    await setToken(token);
    setSaiCommonsToken(token);
    setUser(user);
  }, []);

  const logout = useCallback(async () => {
    await setToken(null);
    setSaiCommonsToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, completeSharedSignIn, logout }),
    [user, loading, completeSharedSignIn, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
