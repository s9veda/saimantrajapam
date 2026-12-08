import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '@/components/Card';
import { Histogram } from '@/components/Histogram';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { DailyCount } from '@/types';
import { useTranslation } from '@/i18n';
import { colors } from '@/lib/theme';

export default function BreakdownScreen() {
  const { t } = useTranslation();
  const { aggregateData, myDaily, loading, error, refreshData } = useApp();
  const { user } = useAuth();
  const [scope, setScope] = useState<'my' | 'all'>('my');
  const showMine = scope === 'my';
  const daily = showMine ? myDaily : aggregateData?.daily ?? [];

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshData} colors={[colors.saffron]} />
        }
        contentContainerStyle={styles.content}
      >
        <LinearGradient colors={[colors.paper, colors.sage]} style={styles.gradientBg}>
          <View style={styles.header}>
            <Text style={styles.title}>{t('breakdown.title')}</Text>
          </View>

          <View style={styles.filter} accessibilityRole="tablist">
              {(['my', 'all'] as const).map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setScope(value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: scope === value }}
                  style={[styles.filterOption, scope === value && styles.filterOptionActive]}
                >
                  <Text style={[styles.filterText, scope === value && styles.filterTextActive]}>{value === 'my' ? user?.name ?? t('breakdown.anonymous') : t('breakdown.all')}</Text>
                </Pressable>
              ))}
          </View>

          {daily.length > 0 && (
            <Card variant="dashboard" style={styles.summaryCard}>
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

          <Card variant="dashboard" style={styles.breakdownCard}>
            <Histogram data={daily as DailyCount[]} />
          </Card>
        </LinearGradient>
      </ScrollView>

      {error && !loading && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  gradientBg: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.forest,
    textAlign: 'center',
    fontFamily: 'Inter_700Bold',
  },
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
  filterOptionActive: {
    backgroundColor: colors.forest,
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
  breakdownCard: {
    marginBottom: 16,
  },
  summaryCard: {
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.forest,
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
  errorBanner: {
    padding: 16,
    backgroundColor: colors.errorBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.errorLine,
    margin: 20,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    textAlign: 'center',
    fontFamily: 'Inter_400Regular',
  },
});