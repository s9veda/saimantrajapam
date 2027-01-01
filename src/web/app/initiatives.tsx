import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AddButton, api as commons, bg, createTheme, DrawerLanguageProvider, DrawerThemeProvider, fg, ManagementHeader, ManagementSearch, themed, useDrawerTranslation,
  type Center, type User,
} from '@saicommons/drawer';
import { Button } from '@/components/Button';
import { InitiativeFormModal } from '@/components/InitiativeFormModal';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/date';
import { canManageInitiative, countText, GENERAL_ID, initiativeName, initiativeStatus } from '@/lib/initiatives';
import { colors, drawerTheme } from '@/lib/theme';
import { api } from '@/services/api';
import '@/services/saicommons';
import type { Initiative } from '@/types';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Administrators and editors only. The API enforces the same rule. */
export default function InitiativesScreen() {
  const { user, loading } = useAuth();
  const { locale } = useTranslation();
  if (loading) return <View style={styles.screen} />;
  if (!user || (user.role !== 'admin' && !user.editor_for.length)) return <Redirect href="/" />;
  return (
    <DrawerLanguageProvider locale={locale}>
      <DrawerThemeProvider theme={createTheme(drawerTheme)}>
        <SafeAreaView style={[styles.screen, { backgroundColor: bg(colors.surface) }]}>
          <InitiativesContent key={user.id} user={user} />
        </SafeAreaView>
      </DrawerThemeProvider>
    </DrawerLanguageProvider>
  );
}

function InitiativesContent({ user }: { user: User }) {
  const { t, locale } = useTranslation();
  const drawerText = useDrawerTranslation();
  const isAdmin = user.role === 'admin';
  const wide = useWindowDimensions().width >= 720;
  const { refreshData } = useApp();
  const [initiatives, setInitiatives] = useState<Initiative[] | null>(null);
  const [centers, setCenters] = useState<Center[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState('');
  /** The one being edited, `null` for a new one, `undefined` when the form is closed. */
  const [editing, setEditing] = useState<Initiative | null | undefined>(undefined);

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    setBusy(true);
    const [list, allCenters] = await Promise.all([api.fetchInitiatives(), commons.centers().catch(() => null)]);
    if (!isActive()) return;
    if (list.ok) setInitiatives(list.data.initiatives);
    if (allCenters) setCenters(allCenters);
    setError(!list.ok || !allCenters ? t('errors.loadFailed') : '');
    setBusy(false);
  }, [t]);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the spinner while loading.
    void load(() => active);
    return () => {
      active = false;
    };
  }, [load]);

  const changed = () => {
    void load();
    void refreshData();
  };

  const remove = async (one: Initiative) => {
    const message = t('initiatives.deleteConfirm').replace('{name}', initiativeName(one, t));
    // Alert.alert has no buttons on web.
    const confirmed = Platform.OS === 'web' ? window.confirm(message) : await new Promise<boolean>((resolve) => Alert.alert(message, undefined, [
      { text: t('initiatives.cancel'), style: 'cancel', onPress: () => resolve(false) },
      { text: t('initiatives.delete'), style: 'destructive', onPress: () => resolve(true) },
    ]));
    if (!confirmed) return;
    setError('');
    const result = await api.deleteInitiative(one.id);
    if (result.ok) changed();
    else setError(result.error);
  };

  const myCenters = isAdmin ? centers : centers.filter((center) => user.editor_for.includes(center.id));
  const mine = (initiatives ?? []).filter((one) => canManageInitiative(one, user));
  const wanted = search.trim().toLowerCase();
  const shown = mine.filter((one) => `${initiativeName(one, t)} ${one.description}`.toLowerCase().includes(wanted));
  const today = todayIso();
  const day = new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
  const formatDate = (value: string) => day.format(new Date(`${value}T00:00:00Z`));
  const datesOf = (one: Initiative) => {
    if (one.start_date && one.end_date) return `${formatDate(one.start_date)} – ${formatDate(one.end_date)}`;
    if (one.end_date) return t('initiatives.until').replace('{date}', formatDate(one.end_date));
    if (one.start_date) return t('initiatives.from').replace('{date}', formatDate(one.start_date));
    return t('initiatives.alwaysOpen');
  };
  // As in the drawer's management screens, Escape leaves. An open dialog takes it first.
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let pressedHere = false;
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Escape') pressedHere = !document.querySelector('[aria-modal="true"]');
    };
    const up = (event: KeyboardEvent) => {
      // Escape that dismissed a browser prompt arrives with no key press here.
      if (event.key === 'Escape' && pressedHere) goBack();
      pressedHere = false;
    };
    // Capture, so an open dialog is still on the page when this looks for it.
    document.addEventListener('keydown', down, true);
    document.addEventListener('keyup', up, true);
    return () => {
      document.removeEventListener('keydown', down, true);
      document.removeEventListener('keyup', up, true);
    };
  }, []);

  // An editor can only create one for a center, so wait for the centers.
  const add = initiatives && (isAdmin || myCenters.length > 0) ? () => setEditing(null) : undefined;
  const total = shown.length === mine.length ? String(mine.length) : `${shown.length}/${mine.length}`;

  const action = (label: string, Icon: typeof Pencil, text: string, color: string, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={wide ? styles.action : styles.actionCompact}>
      <Icon color={fg(color)} size={17} strokeWidth={1.3} />
      {wide ? <Text style={[styles.actionText, { color: fg(color) }]}>{text}</Text> : null}
    </Pressable>
  );

  return (
    <View style={styles.screen}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('initiatives.back')}
          onPress={goBack}
          hitSlop={8}
        >
          <ArrowLeft color={fg(colors.ink)} size={22} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.barTitle}>{t('initiatives.manage')}</Text>
      </View>

      {Platform.OS !== 'web' ? (
        <ManagementHeader
          title={t('initiatives.title')}
          description={t('initiatives.count').replace('{count}', total)}
          addLabel={t('initiatives.add')}
          onAdd={add}
        />
      ) : (
        <View style={styles.addRow}>{add ? <AddButton label={t('initiatives.add')} onPress={add} /> : null}</View>
      )}
      <View style={styles.content}>
        <ManagementSearch label={t('initiatives.search')} value={search} onChangeText={setSearch} />
        {error ? (
          <View style={styles.errorRow}>
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
            <Button variant="outline" size="sm" onPress={() => void load()}>{t('errors.retry')}</Button>
          </View>
        ) : null}
      </View>

      {!initiatives ? (busy ? <ActivityIndicator style={styles.spinner} color={fg(colors.primary) as string} /> : null) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={busy} onRefresh={() => void load()} colors={[colors.primary]} />}
        >
          {shown.length === 0 ? (
            <Text style={styles.empty}>{t(mine.length === 0 ? 'initiatives.empty' : 'initiatives.noneFound')}</Text>
          ) : shown.map((one) => (
            <View key={one.id} style={styles.content}>
              <View style={[styles.row, wide && styles.rowWide]}>
                <View style={styles.rowCopy}>
                  <View style={styles.heading}>
                    <Text style={styles.name}>{initiativeName(one, t)}</Text>
                    <Text style={styles.status}>{t(`initiatives.${initiativeStatus(one, today)}`)}</Text>
                  </View>
                  <Text style={styles.meta}>
                    {[countText(one, t), datesOf(one), centers.find((center) => center.id === one.center_id)?.name].filter(Boolean).join(' · ')}
                  </Text>
                  {one.description ? <Text style={styles.meta}>{one.description}</Text> : null}
                </View>
                <View style={styles.actions}>
                  {action(t('initiatives.editNamed').replace('{name}', initiativeName(one, t)), Pencil, drawerText('edit'), colors.primary, () => setEditing(one))}
                  {one.id !== GENERAL_ID && !one.entries
                    ? action(t('initiatives.deleteNamed').replace('{name}', initiativeName(one, t)), Trash2, t('initiatives.delete'), colors.error, () => void remove(one))
                    : null}
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
      {editing !== undefined ? (
        <InitiativeFormModal
          initiative={editing}
          centers={myCenters}
          isAdmin={isAdmin}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            changed();
          }}
        />
      ) : null}
    </View>
  );
}

// Sizes follow the drawer's management screens.
const styles = themed(StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.surface },
  bar: { minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  barTitle: { color: colors.ink, fontSize: 18, fontFamily: 'Inter_700Bold', flexShrink: 1 },
  addRow: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16, flexDirection: 'row', justifyContent: 'flex-end' },
  content: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 16 },
  list: { paddingBottom: 28 },
  spinner: { marginTop: 32 },
  row: { paddingVertical: 6, paddingHorizontal: 2, borderBottomWidth: 1, borderColor: colors.line },
  rowWide: { minHeight: 58, flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  rowCopy: { flex: 1, minWidth: 0, paddingVertical: 8 },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  name: { color: colors.ink, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  status: { color: colors.primaryDeep, fontSize: 10, fontFamily: 'Inter_700Bold' },
  meta: { color: colors.muted, fontSize: 11, marginTop: 2, fontFamily: 'Inter_400Regular' },
  actions: { flexDirection: 'row', alignItems: 'flex-start' },
  action: { width: 48, height: 42, alignItems: 'center', justifyContent: 'center', gap: 2 },
  actionCompact: { height: 30, paddingRight: 14, justifyContent: 'center' },
  actionText: { fontSize: 10, fontFamily: 'Inter_400Regular' },
  empty: { color: colors.muted, fontSize: 13, textAlign: 'center', padding: 28, fontFamily: 'Inter_400Regular' },
  errorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  errorText: { color: colors.error, fontSize: 13, flexShrink: 1, fontFamily: 'Inter_400Regular' },
}));
