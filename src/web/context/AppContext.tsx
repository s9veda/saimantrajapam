import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import type { AggregateData, DailyCount, Initiative } from '@/types';
import { todayIso } from '@/lib/date';
import { enteredHere, recordEntry } from '@/lib/dailyLimit';
import { useTranslation } from '@/i18n';
import { activeInitiatives, pickInitiative } from '@/lib/initiatives';

const DEFAULT_KEY = 'saimantrajapam:default-initiative';

interface AppContextType {
  aggregateData: AggregateData | null;
  myDaily: DailyCount[];
  loading: boolean;
  error: string | null;
  refreshData: () => Promise<void>;
  /** Every initiative; empty when the list could not be loaded. */
  initiatives: Initiative[];
  /** The ones open today. */
  active: Initiative[];
  /** The one the next entry goes to: the one just pressed, or else the person's default. */
  selected: Initiative | null;
  /** Picks another for the next entry only. */
  choose: (id: string) => void;
  /** Kept on this device; `null` when the person has not set one. */
  defaultId: string | null;
  setDefault: (id: string | null) => void;
  submitJapam: (date: string, count: number, initiativeId?: string) => Promise<{ success: boolean; error?: string }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const userId = user?.id ?? null;
  const [aggregateData, setAggregateData] = useState<AggregateData | null>(null);
  const [myDaily, setMyDaily] = useState<DailyCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [defaultId, setDefaultId] = useState<string | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const active = useMemo(() => activeInitiatives(initiatives, todayIso()), [initiatives]);
  const selected = active.find((one) => one.id === pickedId) ?? pickInitiative(active, defaultId);

  useEffect(() => {
    AsyncStorage.getItem(DEFAULT_KEY).then(setDefaultId).catch(() => {});
  }, []);

  const setDefault = useCallback((id: string | null) => {
    setDefaultId(id);
    setPickedId(null);
    (id ? AsyncStorage.setItem(DEFAULT_KEY, id) : AsyncStorage.removeItem(DEFAULT_KEY)).catch(() => {});
  }, []);

  const loadChantData = useCallback(async (isActive: () => boolean = () => true) => {
    setLoading(true);
    setError(null);
    const [res, mine, list] = await Promise.all([
      api.fetchAggregates(),
      api.fetchUserDaily(userId),
      api.fetchSavedInitiatives(),
    ]);
    if (!isActive()) return;
    // Without the list the dashboard has no counts, but entries still go to General.
    if (list.ok) setInitiatives(list.data.initiatives ?? []);
    else setError(list.error);
    if (res.ok) setAggregateData(res.data);
    else setError(res.error);
    if (mine.ok) setMyDaily(mine.data.daily);
    else {
      setMyDaily([]);
      setError(mine.error);
    }
    setLoading(false);
  }, [userId]);

  const refreshData = useCallback(() => loadChantData(), [loadChantData]);

  const submitJapam = useCallback(
    async (date: string, count: number, initiativeId?: string) => {
      // A daily limit is checked against what this device has already entered.
      const limit = initiatives.find((one) => one.id === initiativeId)?.max_per_day ?? null;
      if (limit !== null && initiativeId) {
        const left = Math.max(0, limit - await enteredHere(AsyncStorage, initiativeId, date, userId));
        if (count > left) {
          return { success: false, error: t('initiatives.limitLeft').replace('{max}', limit.toLocaleString()).replace('{left}', left.toLocaleString()) };
        }
      }
      const res = await api.submitJapam({
        user_id: user?.id ?? null,
        name: user?.name ?? null,
        date,
        count,
        ...(initiativeId ? { initiative_id: initiativeId } : {}),
      });
      if (!res.ok) {
        // It may have been closed or changed since the list was read.
        if (res.status === 400) void refreshData();
        return { success: false, error: res.error };
      }
      if (limit !== null && initiativeId) await recordEntry(AsyncStorage, initiativeId, date, userId, count, todayIso());
      setPickedId(null);
      await refreshData();
      return { success: true };
    },
    [user, userId, refreshData, initiatives, t],
  );

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the spinner while the new user's data loads.
    void loadChantData(() => active);
    return () => {
      active = false;
    };
  }, [loadChantData]);

  const value = useMemo(
    () => ({ aggregateData, myDaily, loading, error, refreshData, initiatives, active, selected, choose: setPickedId, defaultId, setDefault, submitJapam }),
    [aggregateData, myDaily, loading, error, refreshData, initiatives, active, selected, defaultId, setDefault, submitJapam],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
}
