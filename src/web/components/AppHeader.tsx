import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerLanguageProvider, ProfileButton, ThemeToggle, themed } from '@saicommons/drawer';
import { ProfileDrawer } from './ProfileDrawer';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { colors } from '@/lib/theme';

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <Text style={styles.title} numberOfLines={1}>{t('app.title')}</Text>
      <DrawerLanguageProvider locale={locale}>
        <View style={styles.actions}>
          <ThemeToggle />
          <ProfileButton user={user} onPress={() => setOpen(true)} />
        </View>
      </DrawerLanguageProvider>
      {open && <ProfileDrawer visible={open} onClose={() => setOpen(false)} />}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 8,
    backgroundColor: colors.forest,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.white },
}));
