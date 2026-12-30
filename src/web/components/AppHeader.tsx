import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerLanguageProvider, ProfileButton, ThemeToggle, themed } from '@saicommons/drawer';
import { ConnectionDot } from './ConnectionDot';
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
    // Set here, outside themed(), so dark mode keeps the header colour.
    <View style={[styles.container, { paddingTop: insets.top + 8, backgroundColor: colors.primary }]}>
      <View>
        <Image source={require('../assets/saimantrajapam-header.png')} style={styles.appIcon} />
        <View style={styles.appIconDot}>
          <ConnectionDot />
        </View>
      </View>
      <Text style={styles.title} numberOfLines={2}>{t('app.title')}</Text>
      <DrawerLanguageProvider locale={locale}>
        <View style={styles.actions}>
          <ThemeToggle color={colors.primaryDeep} />
          <ProfileButton user={user} onPress={() => setOpen(true)} color={colors.primaryDeep} dotColor={colors.white} />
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
  },
  appIcon: { width: 88, height: 88 },
  appIconDot: { position: 'absolute', right: 0, bottom: 0 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 18, color: colors.white, fontFamily: 'Inter_800ExtraBold' },
}));
