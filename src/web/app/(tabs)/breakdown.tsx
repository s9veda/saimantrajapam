import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Card } from '@/components/Card';
import { Histogram } from '@/components/Histogram';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { DailyCount } from '@/types';
import { useTranslation } from '@/i18n';
import { screenStyles } from '@/lib/screenStyles';
import { colors } from '@/lib/theme';
import { themed, bg } from '@saicommons/drawer';

export default function BreakdownScreen() {
  const { t } = useTranslation();
  const { aggregateData, myDaily, loading, error, refreshData } = useApp();
  const { user } = useAuth();
  const [scope, setScope] = useState<'my' | 'all'>('all');
  const showMine = scope === 'my';
  const daily = showMine ? myDaily : aggregateData?.daily ?? [];

  return (
    <View style={screenStyles.container}>
      <ScrollView
        style={screenStyles.scrollView}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshData} colors={[colors.saffron]} />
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
                  style={[styles.filterOption, scope === value && styles.filterOptionActive]}
                >
                  <Text style={[styles.filterText, scope === value && styles.filterTextActive]}>{value === 'my' ? user?.name ?? t('breakdown.anonymous') : t('breakdown.all')}</Text>
                </Pressable>
              ))}
          </View>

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
            <Histogram data={daily as DailyCount[]} />
          </Card>
        </LinearGradient>
      </ScrollView>

      {error && !loading && (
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
}));