import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import type { AggregateData, DailyCount } from '@/types';

interface AppContextType {
  aggregateData: AggregateData | null;
  myDaily: DailyCount[];
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  submitJapam: (date: string, count: number) => Promise<{ success: boolean; error?: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [aggregateData, setAggregateData] = useState<AggregateData | null>(null);
  const [myDaily, setMyDaily] = useState<DailyCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [res, mine] = await Promise.all([
      api.fetchAggregates(),
      api.fetchUserDaily(userId),
    ]);
    if (res.ok) setAggregateData(res.data);
    else setError(res.error);
    if (mine.ok) setMyDaily(mine.data.daily);
    else setError(mine.error);
    setLoading(false);
  }, [userId]);

  const submitJapam = useCallback(
    async (date: string, count: number) => {
      const res = await api.submitJapam(
        { user_id: user?.id ?? null, name: user?.name ?? null, date, count },
      );
      if (!res.ok) return { success: false, error: res.error };
      await refreshData();
      return { success: true };
    },
    [user, refreshData],
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      api.fetchAggregates(),
      api.fetchUserDaily(userId),
    ]).then(([res, mine]) => {
      if (!active) return;
      if (res.ok) setAggregateData(res.data);
      else setError(res.error);
      setMyDaily(mine.ok ? mine.data.daily : []);
      if (!mine.ok) setError(mine.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  const value = useMemo(
    () => ({ aggregateData, myDaily, loading, error, refreshData, submitJapam }),
    [aggregateData, myDaily, loading, error, refreshData, submitJapam],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
