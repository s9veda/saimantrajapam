import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { canSeeLocations } from '@/lib/initiatives';
import { useNavLayout } from '@/lib/navLayout';
import { colors } from '@/lib/theme';
import { bg, fg, line } from '@saicommons/drawer';

export default function TabLayout() {
  const { t } = useTranslation();
  const isLeftNav = useNavLayout() === 'left';
  const { user } = useAuth();
  const { initiatives } = useApp();
  const showLocations = canSeeLocations(user, initiatives);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: bg(colors.paper) },
        tabBarActiveTintColor: fg(colors.primary),
        tabBarInactiveTintColor: fg(colors.muted),
        tabBarStyle: {
          display: isLeftNav ? 'none' : 'flex',
          backgroundColor: bg(colors.surface),
          borderTopWidth: 1,
          borderTopColor: line(colors.line),
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: 'Inter_600SemiBold',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.dashboard'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="breakdown"
        options={{
          title: t('tabs.breakdown'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart-outline" size={size} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="locations"
        options={{
          // `href: null` leaves the tab out.
          href: showLocations ? undefined : null,
          title: t('adminMap.title'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="map-outline" size={size} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}