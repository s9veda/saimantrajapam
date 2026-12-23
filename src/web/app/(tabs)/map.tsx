import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Platform } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { MapComponent } from '@/components/MapComponent';
import { Card } from '@/components/Card';
import { useApp } from '@/context/AppContext';
import { useTranslation } from '@/i18n';
import { screenStyles } from '@/lib/screenStyles';
import { colors } from '@/lib/theme';

// The map is hidden from navigation; it opens only on web with ?map=1.
export default function MapScreen() {
  const { map } = useLocalSearchParams<{ map?: string }>();
  if (Platform.OS !== 'web' || map !== '1') return <Redirect href="/" />;
  return <MapContent />;
}

function MapContent() {
  const { t } = useTranslation();
  const { aggregateData, loading, error, refreshData } = useApp();
  const locations = aggregateData?.locations ?? [];

  return (
    <View style={screenStyles.container}>
      <ScrollView
        style={screenStyles.scrollView}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={refreshData} colors={[colors.saffron]} />
        }
        contentContainerStyle={screenStyles.content}
      >
        <LinearGradient colors={[colors.paper, colors.paper]} style={screenStyles.gradientBg}>
          <View style={screenStyles.header}>
            <Text style={screenStyles.title}>{t('map.title')}</Text>
          </View>

          <Card style={styles.mapCard} padding={0}>
            <MapComponent locations={locations} t={t} />
          </Card>

          {locations.length > 0 && (
            <Card style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>{t('map.locationSummary')}</Text>
              <View style={styles.summaryList}>
                {locations.map((loc, index) => (
                  <View key={index} style={styles.summaryItem}>
                    <View style={styles.summaryInfo}>
                      <Text style={styles.summaryLocation}>
                        {loc.city && loc.country ? `${loc.city}, ${loc.country}` : (loc.country || t('map.noLocations'))}
                      </Text>
                      <Text style={styles.summaryCoords}>
                        {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                      </Text>
                    </View>
                    <Text style={styles.summaryCount}>{loc.count} {t('map.chants')}</Text>
                  </View>
                ))}
              </View>
            </Card>
          )}
        </LinearGradient>
      </ScrollView>

      {error && !loading && (
        <View style={screenStyles.errorBanner}>
          <Text style={screenStyles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  mapCard: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  summaryCard: {
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.forest,
    marginBottom: 12,
    fontFamily: 'Inter_700Bold',
  },
  summaryList: {
    gap: 10,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
  },
  summaryInfo: {
    flex: 1,
  },
  summaryLocation: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.ink,
    fontFamily: 'Inter_600SemiBold',
  },
  summaryCoords: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
    fontFamily: 'Inter_400Regular',
  },
  summaryCount: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.saffron,
    fontFamily: 'Inter_700Bold',
  },
});