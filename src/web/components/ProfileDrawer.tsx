import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowRight, MapPin } from 'lucide-react-native';
import { ProfileDrawer as SharedProfileDrawer, type DrawerSection, fg } from '@saicommons/drawer';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { colors } from '@/lib/theme';
import '@/services/saicommons';

const drawerTheme = {
  primary: colors.primary, primaryLight: colors.primaryTint, ok: colors.primary, accent: colors.primaryDeep,
  text: colors.ink, muted: colors.muted, border: colors.line,
  addButton: colors.primaryDeep, headingText: colors.white, introText: colors.white,
};

export function ProfileDrawer({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, logout, completeSharedSignIn } = useAuth();
  const { t, language } = useTranslation();
  const isAdmin = user?.role === 'admin';

  const adminSections = useMemo<DrawerSection[]>(() => (isAdmin ? [{
    id: 'admin-locations',
    order: 11,
    enabled: true,
    render: (ctx) => (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          ctx.onClose();
          router.push('/locations');
        }}
        style={ctx.styles.managementButton}
      >
        <MapPin color={fg(colors.primary)} size={17} />
        <View style={{ flex: 1 }}>
          <Text style={ctx.styles.sectionTitle}>{t('adminMap.title')}</Text>
          <Text style={{ color: fg(ctx.colors.muted), fontSize: 10, marginTop: 4 }}>{t('adminMap.hint')}</Text>
        </View>
        <ArrowRight color={fg(ctx.colors.muted)} size={16} />
      </Pressable>
    ),
  }] : []), [isAdmin, t]);

  return (
    <SharedProfileDrawer
      theme={drawerTheme}
      visible={visible}
      user={user}
      onClose={onClose}
      onSignedIn={async (sharedUser, token) => {
        await completeSharedSignIn(sharedUser, token);
        onClose();
      }}
      onSignOut={async () => {
        await logout();
        onClose();
      }}
      authConfig={{
        enableReviewLogin: process.env.EXPO_PUBLIC_ENABLE_REVIEW_LOGIN === 'true',
        enableReviewLoginOnWeb: true,
      }}
      enableRegistration
      enableManagement
      language={language}
      signedOutDescription={t('profile.signedOutBody')}
      sections={adminSections}
    />
  );
}
