import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { PanelBottom, PanelLeft } from 'lucide-react-native';
import { useTranslation } from '@/i18n';
import { setNavLayout, useNavLayout } from '@/lib/navLayout';
import { colors } from '@/lib/theme';

/** Header button that switches between bottom tabs and left navigation. Matches `ThemeToggle`. */
export function NavLayoutToggle() {
  const { t } = useTranslation();
  const isLeftNav = useNavLayout() === 'left';
  const Icon = isLeftNav ? PanelLeft : PanelBottom;
  const label = t(isLeftNav ? 'nav.useBottomTabs' : 'nav.useLeftNav');

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      // Web shows this as the hover tooltip.
      {...({ title: label } as object)}
      onPress={() => setNavLayout(isLeftNav ? 'bottom' : 'left')}
      style={({ pressed }) => [styles.button, pressed && { opacity: 0.72 }]}
    >
      <Icon color={colors.white} size={20} strokeWidth={1.8} />
    </Pressable>
  );
}

// Outside themed(), so dark mode keeps the header colour.
const styles = StyleSheet.create({
  button: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.primaryDeep, alignItems: 'center', justifyContent: 'center' },
});
