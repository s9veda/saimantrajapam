import React from 'react';
import { configureApi, ProfileDrawer as SharedProfileDrawer, type User as DrawerUser } from '@saicommons/drawer';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { SAICOMMONS_API_BASE, SAICOMMONS_API_KEY } from '@/services/saicommons';

configureApi({
  baseUrl: SAICOMMONS_API_BASE,
  apiKey: SAICOMMONS_API_KEY,
});

export function ProfileDrawer({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, logout, completeSharedSignIn } = useAuth();
  const { t, language } = useTranslation();
  const drawerUser: DrawerUser | null = user ? {
    id: user.id, email: user.email, name: user.name, gender: user.gender,
    associated_centers: user.associated_centers, is_admin: user.is_admin,
    editor_for: user.editor_for, role: user.role,
  } : null;

  return (
    <SharedProfileDrawer
      visible={visible}
      user={drawerUser}
      onClose={onClose}
      onSignedIn={async (sharedUser, token) => {
        await completeSharedSignIn({
          id: sharedUser.id,
          email: sharedUser.email,
          name: sharedUser.name,
          gender: sharedUser.gender,
          associated_centers: sharedUser.associated_centers,
          is_admin: sharedUser.is_admin,
          editor_for: sharedUser.editor_for,
          role: sharedUser.role,
        }, token);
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
    />
  );
}
