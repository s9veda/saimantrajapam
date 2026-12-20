import React from 'react';
import { ProfileDrawer as SharedProfileDrawer } from '@saicommons/drawer';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import '@/services/saicommons';

export function ProfileDrawer({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { user, logout, completeSharedSignIn } = useAuth();
  const { t, language } = useTranslation();

  return (
    <SharedProfileDrawer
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
    />
  );
}
