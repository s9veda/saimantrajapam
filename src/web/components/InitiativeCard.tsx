import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fg, themed } from '@saicommons/drawer';
import { Card } from './Card';
import { useTranslation } from '@/i18n';
import { addDays, countText, daysLeft, GRACE_DAYS, initiativeName } from '@/lib/initiatives';
import { colors } from '@/lib/theme';
import type { Initiative } from '@/types';

/** An open initiative on the dashboard. Pressing it makes it the one to submit to. */
export function InitiativeCard({ initiative, today, alone, selected, onPress, isDefault, onToggleDefault }: {
  initiative: Initiative;
  today: string;
  /** The only one open: its total is shown large, as there is nothing to choose between. */
  alone: boolean;
  selected: boolean;
  onPress: () => void;
  /** Where the submit dialog starts. Offered only when there is more than one to choose from. */
  isDefault: boolean;
  onToggleDefault: () => void;
}) {
  const { t, locale } = useTranslation();
  const left = daysLeft(initiative, today);
  const lastDayToAdd = left !== null && left < 0
    ? new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' })
      .format(new Date(`${addDays(initiative.end_date, GRACE_DAYS)}T00:00:00Z`))
    : '';
  const share = initiative.goal ? Math.min(1, initiative.total / initiative.goal) : null;

  return (
    // The star sits over the card rather than inside it: a button cannot hold another on web.
    <View>
      <Pressable accessibilityRole={alone ? undefined : 'radio'} accessibilityState={alone ? undefined : { checked: selected }} aria-checked={alone ? undefined : selected} disabled={alone} onPress={onPress}>
        <Card style={selected ? styles.selected : undefined}>
          <Text style={[styles.name, alone ? styles.centered : styles.beside]}>{initiativeName(initiative, t)}</Text>
          {initiative.description ? <Text style={[styles.description, alone && styles.centered]}>{initiative.description}</Text> : null}
          {alone ? <Text style={[styles.total, styles.centered]}>{initiative.total.toLocaleString()}</Text> : null}
          {!alone || initiative.goal !== null ? <Text style={[styles.count, alone && styles.centered]}>{countText(initiative, t)}</Text> : null}
          {share === null ? null : (
            <View style={styles.track}>
              {/* Set here, outside themed(), so dark mode keeps the bar colour. */}
              <View style={{ height: 8, borderRadius: 4, width: `${share * 100}%`, backgroundColor: colors.primary }} />
            </View>
          )}
          {left === null ? null : (
            <Text style={[styles.left, alone && styles.centered]}>{left < 0 ? t('initiatives.lateEntries').replace('{date}', lastDayToAdd)
            : left === 0 ? t('initiatives.lastDay') : t('initiatives.daysLeft').replace('{days}', left.toLocaleString())}</Text>
          )}
        </Card>
      </Pressable>
      {alone ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(isDefault ? 'initiatives.removeDefault' : 'initiatives.makeDefault').replace('{name}', initiativeName(initiative, t))}
          accessibilityState={{ selected: isDefault }}
          onPress={onToggleDefault}
          style={styles.star}
        >
          <Ionicons name={isDefault ? 'star' : 'star-outline'} size={22} color={fg(isDefault ? colors.primaryDeep : colors.muted) as string} />
        </Pressable>
      )}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  selected: { borderColor: colors.primary, borderWidth: 2 },
  name: { fontSize: 16, color: colors.ink, fontFamily: 'Inter_700Bold' },
  description: { marginTop: 4, fontSize: 13, color: colors.muted, fontFamily: 'Inter_400Regular' },
  count: { marginTop: 8, fontSize: 15, color: colors.primary, fontFamily: 'Inter_800ExtraBold' },
  total: { fontSize: 44, color: colors.primary, fontFamily: 'Inter_800ExtraBold' },
  centered: { textAlign: 'center' },
  beside: { paddingRight: 36 },
  star: { position: 'absolute', top: 6, right: 6, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  track: { marginTop: 8, height: 8, borderRadius: 4, backgroundColor: colors.primaryTint, overflow: 'hidden' },
  left: { marginTop: 8, fontSize: 12, color: colors.muted, fontFamily: 'Inter_400Regular' },
}));
