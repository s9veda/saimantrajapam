import React, { type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { usePathname } from 'expo-router';
import { bg } from '@saicommons/drawer';
import { PINNED_NAV_MIN_WIDTH, useNavLayout } from '@/lib/navLayout';
import { colors } from '@/lib/theme';
import { AppHeader } from './AppHeader';
import { PinnedSideNav } from './SideNav';

/** The header above every screen, with the left navigation beside the screen when it is pinned. */
export function AppShell({ children }: { children: ReactNode }) {
  const isLeftNav = useNavLayout() === 'left';
  const isWideWindow = useWindowDimensions().width >= PINNED_NAV_MIN_WIDTH;
  // A management screen fills the window under its own title bar, like the drawer's.
  const fullScreen = usePathname() === '/initiatives';
  return (
    <View style={{ flex: 1, backgroundColor: bg(colors.paper) }}>
      {fullScreen ? null : <AppHeader />}
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {isLeftNav && isWideWindow && !fullScreen ? <PinnedSideNav /> : null}
        <View style={{ flex: 1, minWidth: 0 }}>{children}</View>
      </View>
    </View>
  );
}
