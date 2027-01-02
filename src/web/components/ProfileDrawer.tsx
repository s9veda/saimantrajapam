import React, { useMemo } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router, type Href } from 'expo-router';
import { ArrowRight, Target } from 'lucide-react-native';
import { ProfileDrawer as SharedProfileDrawer, type DrawerSection, fg } from '@saicommons/drawer';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { colors, drawerTheme } from '@/lib/theme';
import '@/services/saicommons';


export function ProfileDrawer({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, logout, completeSharedSignIn } = useAuth();
  const { t, language } = useTranslation();
  const isAdmin = user?.role === 'admin';

  const canManageInitiatives = isAdmin || Boolean(user?.editor_for.length);

  const sections = useMemo<DrawerSection[]>(() => {
    const link = (id: string, order: number, Icon: typeof Target, path: '/initiatives', title: string, hint: string): DrawerSection => ({
      id,
      order,
      enabled: true,
      render: (ctx) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            ctx.onClose();
            router.push(path as Href);
          }}
          style={ctx.styles.managementButton}
        >
          <Icon color={fg(colors.primary)} size={17} />
          <View style={{ flex: 1 }}>
            <Text style={ctx.styles.sectionTitle}>{title}</Text>
            <Text style={{ color: fg(ctx.colors.muted), fontSize: 10, marginTop: 4 }}>{hint}</Text>
          </View>
          <ArrowRight color={fg(ctx.colors.muted)} size={16} />
        </Pressable>
      ),
    });
    // The drawer drops app sections ordered below 11.
    return [
      ...(canManageInitiatives ? [link('manage-initiatives', 11, Target, '/initiatives', t('initiatives.manage'), t('initiatives.hint'))] : []),
    ];
  }, [canManageInitiatives, t]);

  return (
    <SharedProfileDrawer
      buildNumber={process.env.EXPO_PUBLIC_BUILD_NUMBER}
      theme={drawerTheme}
      visible={visible}
      user={user}
      onClose={onClose}
      onSignedIn={async (sharedUser, token) => {
        await completeSharedSignIn(sharedUser, token);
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
      sections={sections}
    />
  );
}
