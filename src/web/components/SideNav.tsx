import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, usePathname, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { bg, fg, themed } from '@saicommons/drawer';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { canSeeLocations } from '@/lib/initiatives';
import { PINNED_NAV_WIDTH } from '@/lib/navLayout';
import { SECTION_PATHS, SECTIONS } from '@/lib/sections';
import { colors } from '@/lib/theme';

const DRAWER_WIDTH = 240;

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { initiatives } = useApp();
  const sections = SECTIONS.filter((section) => section.path !== '/locations' || canSeeLocations(user, initiatives));

  const open = (path: (typeof SECTIONS)[number]['path']) => {
    onNavigate?.();
    // From a screen stacked above the sections, go back down to them instead of stacking another copy.
    if (SECTION_PATHS.includes(pathname)) router.navigate(path as Href);
    else router.dismissTo(path as Href);
  };

  return (
    <ScrollView contentContainerStyle={styles.items}>
      {sections.map((section) => {
        const selected = pathname === section.path;
        return (
          <Pressable
            key={section.path}
            accessibilityRole="link"
            accessibilityState={{ selected }}
            onPress={() => open(section.path)}
            style={({ pressed }) => [styles.item, selected && styles.itemSelected, pressed && { opacity: 0.72 }]}
          >
            <Ionicons name={section.icon} size={18} color={fg(selected ? colors.primaryDeep : colors.muted) as string} />
            <Text numberOfLines={1} style={[styles.label, selected && styles.labelSelected]}>{t(section.label)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Left navigation that stays beside the screen on wide windows. */
export function PinnedSideNav() {
  return (
    <SafeAreaView edges={['left', 'bottom']} style={[styles.pinned, { backgroundColor: bg(colors.surface) }]}>
      <NavItems />
    </SafeAreaView>
  );
}

/** Left navigation that slides over the screen on narrow windows, below the header (`top` pixels). */
export function SideNavDrawer({ visible, top, onClose }: { visible: boolean; top: number; onClose: () => void }) {
  const { t } = useTranslation();
  return (
    // Translucent system bars keep `top` measured from the same edge as the header on Android.
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      <SafeAreaProvider>
        {/* The header stays uncovered; pressing it closes the menu too. */}
        <Pressable accessible={false} onPress={onClose} style={{ height: top }} />
        <View style={styles.overlay}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('nav.closeMenu')} onPress={onClose} style={[StyleSheet.absoluteFill, styles.backdrop]} />
          <View style={[styles.drawer, { backgroundColor: bg(colors.surface) }]}>
            <SafeAreaView edges={['left', 'bottom']} style={{ flex: 1 }}>
              <NavItems onNavigate={onClose} />
            </SafeAreaView>
          </View>
        </View>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = themed(StyleSheet.create({
  pinned: { width: PINNED_NAV_WIDTH, borderRightWidth: 1, borderRightColor: colors.line },
  overlay: { flex: 1 },
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.45)' },
  drawer: { position: 'absolute', top: 0, bottom: 0, left: 0, width: DRAWER_WIDTH, maxWidth: '80%' },
  items: { padding: 10, gap: 2 },
  item: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, borderRadius: 8 },
  itemSelected: { backgroundColor: colors.primaryTint },
  label: { flex: 1, color: colors.muted, fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  labelSelected: { color: colors.primaryDeep },
}));
