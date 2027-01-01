import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '@/components/Card';
import { Histogram } from '@/components/Histogram';
import { InitiativeChips } from '@/components/InitiativeChips';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { DailyCount } from '@/types';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/date';
import { GENERAL_ID, initiativeName, initiativeStatus } from '@/lib/initiatives';
import { screenStyles } from '@/lib/screenStyles';
import { api } from '@/services/api';
import { colors } from '@/lib/theme';
import { themed, bg } from '@saicommons/drawer';

export default function BreakdownScreen() {
  const { t } = useTranslation();
  const { aggregateData, myDaily, initiatives, loading, error, refreshData } = useApp();
  const { user } = useAuth();
  const [scope, setScope] = useState<'my' | 'all'>('all');
  const showMine = scope === 'my';
  const [wanted, setWanted] = useState<string | null>(null);
  const userId = user?.id ?? null;
  const today = todayIso();
  // Ended and closed ones stay listed; those not started yet have nothing to show.
  const started = initiatives.filter((one) => initiativeStatus(one, today) !== 'upcoming');
  const filter = started.some((one) => one.id === wanted) ? wanted : null;
  const [filtered, setFiltered] = useState<{ key: string; all: DailyCount[]; mine: DailyCount[]; failed: boolean } | null>(null);
  const key = `${filter} ${userId}`;

  useEffect(() => {
    if (!filter) return;
    let active = true;
    void Promise.all([api.fetchAggregates(filter), api.fetchUserDaily(userId, filter)]).then(([all, mine]) => {
      if (!active) return;
      setFiltered({ key, all: all.ok ? all.data.daily : [], mine: mine.ok ? mine.data.daily : [], failed: !all.ok || !mine.ok });
    });
    return () => {
      active = false;
    };
    // `aggregateData` changes after a submission or a refresh, which makes this read stale.
  }, [filter, userId, key, aggregateData]);

  const shown = filter && filtered?.key === key ? filtered : null;
  const waiting = Boolean(filter) && !shown;
  const daily = filter
    ? (showMine ? shown?.mine : shown?.all) ?? []
    : showMine ? myDaily : aggregateData?.daily ?? [];
  const failed = filter ? Boolean(shown?.failed) : Boolean(error) && !loading;

  return (
    <View style={screenStyles.container}>
      <ScrollView
        style={screenStyles.scrollView}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshData} colors={[colors.primary]} />
        }
        contentContainerStyle={screenStyles.content}
      >
        <LinearGradient colors={[bg(colors.paper), bg(colors.paper)]} style={screenStyles.gradientBg}>
          <View style={screenStyles.header}>
            <Text style={screenStyles.title}>{t('breakdown.title')}</Text>
          </View>

          <View style={styles.filter} accessibilityRole="tablist">
              {(['my', 'all'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setScope(value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: scope === value }}
                  style={[styles.filterOption, scope === value && { backgroundColor: colors.primary }]}
                >
                  <Text style={[styles.filterText, scope === value && styles.filterTextActive]}>{value === 'my' ? user?.name ?? t('breakdown.anonymous') : t('breakdown.all')}</Text>
                </Pressable>
              ))}
          </View>

          {initiatives.some((one) => one.id !== GENERAL_ID) && (
            <View style={styles.initiatives}>
              <InitiativeChips<string | null>
                options={[{ id: null, name: t('initiatives.all') }, ...started.map((one) => ({ id: one.id, name: initiativeName(one, t) }))]}
                value={filter}
                onChange={setWanted}
              />
            </View>
          )}

          {daily.length > 0 && (
            <Card style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>{t('breakdown.summary')}</Text>
              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('breakdown.totalDays')}</Text>
                  <Text style={styles.summaryValue}>{daily.length}</Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('breakdown.totalChants')}</Text>
                  <Text style={styles.summaryValue}>
                    {daily.reduce((sum, d) => sum + d.count, 0).toLocaleString()}
                  </Text>
                </View>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryLabel}>{t('breakdown.dailyAverage')}</Text>
                  <Text style={styles.summaryValue}>
                    {Math.round(daily.reduce((sum, d) => sum + d.count, 0) / daily.length).toLocaleString()}
                  </Text>
                </View>
              </View>
            </Card>
          )}

          <Card style={styles.breakdownCard}>
            {waiting ? <Text style={styles.waiting}>{t('status.loading')}</Text> : <Histogram data={daily} />}
          </Card>
        </LinearGradient>
      </ScrollView>

      {failed && (
        <View style={screenStyles.errorBanner}>
          <Text style={screenStyles.errorText}>{t('errors.loadFailed')}</Text>
        </View>
      )}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  filter: {
    flexDirection: 'row',
    alignSelf: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    padding: 3,
    marginBottom: 16,
  },
  filterOption: {
    minWidth: 72,
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 17,
    alignItems: 'center',
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
  },
  filterTextActive: {
    color: colors.white,
  },
  initiatives: {
    alignItems: 'center',
  },
  waiting: {
    textAlign: 'center',
    color: colors.muted,
    fontFamily: 'Inter_400Regular',
  },
  breakdownCard: {
    marginBottom: 16,
  },
  summaryCard: {
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 16,
    fontFamily: 'Inter_700Bold',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 4,
    fontFamily: 'Inter_400Regular',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.ink,
    fontFamily: 'Inter_700Bold',
  },
}));