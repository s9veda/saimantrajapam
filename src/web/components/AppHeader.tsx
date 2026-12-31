import React, { useState } from 'react';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerLanguageProvider, ProfileButton, ThemeToggle, themed } from '@saicommons/drawer';
import { ConnectionDot } from './ConnectionDot';
import { NavLayoutToggle } from './NavLayoutToggle';
import { SideNavDrawer } from './SideNav';
import { ProfileDrawer } from './ProfileDrawer';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { PINNED_NAV_MIN_WIDTH, useNavLayout } from '@/lib/navLayout';
import { colors } from '@/lib/theme';

/** Below this width the icon and spacing shrink, so the buttons stay on one row beside the title. */
const FULL_SIZE_MIN_WIDTH = 500;

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const isLeftNav = useNavLayout() === 'left';
  const { width } = useWindowDimensions();
  const showMenuButton = isLeftNav && width < PINNED_NAV_MIN_WIDTH;
  const isCompact = width < FULL_SIZE_MIN_WIDTH;
  const iconSize = isCompact ? (width < 360 ? 56 : 72) : 88;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  return (
    // Set here, outside themed(), so dark mode keeps the header colour.
    <View style={[styles.container, isCompact && styles.containerCompact, { paddingTop: insets.top + 8, backgroundColor: colors.primary }]} onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}>
      {showMenuButton && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('nav.openMenu')}
          accessibilityState={{ expanded: isMenuOpen }}
          hitSlop={8}
          onPress={() => setIsMenuOpen(true)}
        >
          <Ionicons name="menu" size={24} color={colors.white} />
        </Pressable>
      )}
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={t('app.title')}
        onPress={() => router.dismissTo('/')}
        style={[styles.home, isCompact && styles.homeCompact]}
      >
        <View>
          <Image source={require('../assets/saimantrajapam-header.png')} style={{ width: iconSize, height: iconSize }} />
          <View style={styles.appIconDot}>
            <ConnectionDot />
          </View>
        </View>
        <Text style={[styles.title, isCompact && styles.titleCompact]} numberOfLines={2}>{t('app.title')}</Text>
      </Pressable>
      <DrawerLanguageProvider locale={locale}>
        <View style={[styles.actions, isCompact && styles.actionsCompact]}>
          <NavLayoutToggle />
          <ThemeToggle color={colors.primaryDeep} />
          <ProfileButton user={user} onPress={() => setOpen(true)} color={colors.primaryDeep} dotColor={colors.white} />
        </View>
      </DrawerLanguageProvider>
      {open && <ProfileDrawer visible={open} onClose={() => setOpen(false)} />}
      <SideNavDrawer visible={showMenuButton && isMenuOpen} top={headerHeight} onClose={() => setIsMenuOpen(false)} />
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
  home: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 12 },
  containerCompact: { gap: 8, paddingHorizontal: 10 },
  homeCompact: { gap: 8 },
  appIconDot: { position: 'absolute', right: 0, bottom: 0 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionsCompact: { gap: 4 },
  title: { flex: 1, fontSize: 18, color: colors.white, fontFamily: 'Inter_800ExtraBold' },
  titleCompact: { fontSize: 15 },
}));
