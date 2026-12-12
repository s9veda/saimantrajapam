import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadToken, readSsoPresenceMarker, setToken, subscribeSsoSync } from '@saicommons/drawer';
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
  const userRef = useRef<SaiCommonsUser | null>(null);
  const ssoMarkerRef = useRef<string | null>(null);
  const syncingRef = useRef(false);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const restoreCurrentSession = useCallback(async (options?: { skipAuth?: boolean }): Promise<SaiCommonsUser | null> => {
    const token = options?.skipAuth ? null : await loadToken();
    setSaiCommonsToken(token);
    const marker = await readSsoPresenceMarker();
    if (!token && !marker) {
      ssoMarkerRef.current = null;
      return null;
    }
    const session = await saicommonsApi.session({ skipAuth: options?.skipAuth || !token });
    ssoMarkerRef.current = await readSsoPresenceMarker();
    return session.user;
  }, []);

  useEffect(() => {
    let active = true;
    const restoreSession = async () => {
      try {
        const nextUser = await restoreCurrentSession();
        if (active) setUser(nextUser);
      } catch (error) {
        if (error instanceof SaiCommonsApiError && error.status === 401) {
          setSaiCommonsToken(null);
          await setToken(null);
          ssoMarkerRef.current = null;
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
  }, [restoreCurrentSession]);

  useEffect(() => {
    return subscribeSsoSync(() => {
      if (syncingRef.current) return;
      syncingRef.current = true;
      void (async () => {
        const currentMarker = await readSsoPresenceMarker();
        if (!currentMarker) {
          if (ssoMarkerRef.current !== null) {
            ssoMarkerRef.current = null;
            setSaiCommonsToken(null);
            await setToken(null);
            setUser(null);
          }
          return;
        }
        if (userRef.current !== null && currentMarker === ssoMarkerRef.current) return;
        const nextUser = await restoreCurrentSession({ skipAuth: true });
        setUser(nextUser);
      })()
        .catch(async (error) => {
          if (error instanceof SaiCommonsApiError && error.status === 401) {
            setSaiCommonsToken(null);
            await setToken(null);
            ssoMarkerRef.current = null;
            setUser(null);
          }
        })
        .finally(() => {
          syncingRef.current = false;
        });
    });
  }, [restoreCurrentSession]);

  const completeSharedSignIn = useCallback<AuthContextType['completeSharedSignIn']>(async (user, token) => {
    await setToken(token);
    setSaiCommonsToken(token);
    ssoMarkerRef.current = await readSsoPresenceMarker();
    setUser(user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await saicommonsApi.logout();
    } catch {
      // Clear local session even if the logout request fails.
    }
    await setToken(null);
    setSaiCommonsToken(null);
    ssoMarkerRef.current = null;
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
