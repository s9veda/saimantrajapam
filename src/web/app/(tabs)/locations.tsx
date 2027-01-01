import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { Card } from '@/components/Card';
import { InitiativeChips } from '@/components/InitiativeChips';
import { LocationMap } from '@/components/LocationMap';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/date';
import { canManageInitiative, canSeeLocations, initiativeName, initiativeStatus } from '@/lib/initiatives';
import { api } from '@/services/api';
import { screenStyles } from '@/lib/screenStyles';
import { colors } from '@/lib/theme';
import type { AdminLocations, Initiative } from '@/types';
import { themed } from '@saicommons/drawer';

/**
 * Where people are chanting from: everywhere for administrators, and for a center editor the initiatives of their
 * centers. The API enforces the same rule.
 */
export default function LocationsScreen() {
  const { user, loading } = useAuth();
  const app = useApp();
  const allowed = canSeeLocations(user, app.initiatives);
  // An editor's right to be here depends on the initiatives.
  if (loading || (!allowed && app.loading)) return <View style={screenStyles.container} />;
  if (!user || !allowed) return <Redirect href="/" />;
  return <LocationsContent key={user.id} user={user} initiatives={app.initiatives} />;
}

function LocationsContent({ user, initiatives }: { user: { role: string; editor_for: number[] }; initiatives: Initiative[] }) {
  const { t } = useTranslation();
  const [wanted, setWanted] = useState<string | null>(null);
  const theirs = initiatives.filter((one) => canManageInitiative(one, user) && initiativeStatus(one, todayIso()) !== 'upcoming');
  const filter = theirs.some((one) => one.id === wanted) ? wanted : null;
  const [data, setData] = useState<AdminLocations | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    setBusy(true);
    const result = await api.fetchAdminLocations(filter);
    if (!isActive()) return;
    if (result.ok) {
      setData(result.data);
      setSelected(null);
    }
    setFailed(!result.ok);
    setBusy(false);
  }, [filter]);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the spinner while loading.
    void load(() => active);
    return () => {
      active = false;
    };
  }, [load]);

  const locations = data?.locations ?? [];
  const chosen = selected === null ? undefined : locations[selected];
  const totals = data ? [
    [t('adminMap.users'), data.users],
    [t('map.chants'), data.chants],
    [t('map.locations'), locations.length],
  ] as const : [];

  return (
    <View style={screenStyles.container}>
      <ScrollView
        style={screenStyles.scrollView}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={busy} onRefresh={() => void load()} colors={[colors.primary]} />}
      >
        <Text style={screenStyles.title}>{t('adminMap.title')}</Text>
        {theirs.length > 1 && (
          <InitiativeChips<string | null>
            options={[{ id: null, name: t('initiatives.all') }, ...theirs.map((one) => ({ id: one.id, name: initiativeName(one, t) }))]}
            value={filter}
            onChange={(id) => {
              // The other initiative's places would be wrong until the new ones arrive.
              if (id !== filter) setData(null);
              setWanted(id);
            }}
          />
        )}
        {data ? (
          <>
            <Card>
              <View style={styles.totals}>
                {totals.map(([label, value]) => (
                  <View key={label} style={styles.total}>
                    <Text style={styles.totalValue}>{value.toLocaleString()}</Text>
                    <Text style={[styles.muted, styles.label]}>{label}</Text>
                  </View>
                ))}
              </View>
            </Card>
            <Card>
              <LocationMap locations={locations} selected={selected} onSelect={setSelected} zoom={zoom} onZoom={setZoom} />
              {chosen ? (
                <Text style={styles.chosen} accessibilityLiveRegion="polite">
                  {chosen.city}, {chosen.country} — {t('adminMap.users')}: {chosen.users.toLocaleString()} · {chosen.chants.toLocaleString()} {t('map.chants')}
                </Text>
              ) : null}
            </Card>
            <Card>
              {locations.length === 0 ? <Text style={styles.muted}>{t('map.noLocations')}</Text> : locations.map((place, index) => (
                <Pressable
                  key={`${place.country}-${place.city}`}
                  onPress={() => setSelected(index)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: index === selected }}
                  style={[styles.row, index === selected && styles.rowSelected]}
                >
                  <Text style={styles.place}>{place.city}, {place.country}</Text>
                  <View style={styles.counts}>
                    <Text style={styles.chants}>{place.chants.toLocaleString()} {t('map.chants')}</Text>
                    <Text style={styles.muted}>{t('adminMap.users')}: {place.users.toLocaleString()}</Text>
                  </View>
                </Pressable>
              ))}
            </Card>
            <Text style={styles.note}>{t('adminMap.note')}</Text>
          </>
        ) : null}
      </ScrollView>
      {failed && !busy ? (
        <View style={screenStyles.errorBanner}>
          <Text style={screenStyles.errorText}>{t('errors.loadFailed')}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  content: { padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  totals: { flexDirection: 'row', justifyContent: 'space-around' },
  total: { alignItems: 'center' },
  label: { textTransform: 'capitalize' },
  totalValue: { fontSize: 24, color: colors.primary, fontFamily: 'Inter_800ExtraBold' },
  muted: { fontSize: 12, color: colors.muted, fontFamily: 'Inter_400Regular' },
  chosen: { marginTop: 8, fontSize: 14, color: colors.ink, textAlign: 'center', fontFamily: 'Inter_600SemiBold' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 10, borderRadius: 10 },
  rowSelected: { backgroundColor: colors.primaryTint },
  place: { flex: 1, fontSize: 14, color: colors.ink, fontFamily: 'Inter_600SemiBold' },
  counts: { alignItems: 'flex-end' },
  chants: { fontSize: 14, color: colors.primary, fontFamily: 'Inter_700Bold' },
  note: { fontSize: 12, color: colors.muted, textAlign: 'center', fontFamily: 'Inter_400Regular' },
}));
