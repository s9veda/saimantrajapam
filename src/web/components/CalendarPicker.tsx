import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fg, themed } from '@saicommons/drawer';
import { useTranslation } from '@/i18n';
import { todayIso } from '@/lib/date';
import { firstWeekday, monthWeeks, shiftMonth } from '@/lib/month';
import { colors } from '@/lib/theme';

/**
 * A month to tap a day in. Pressing the month's name shows a year of months instead, for dates further away.
 * Dates are YYYY-MM-DD; days outside `min` to `max` cannot be chosen.
 */
export function CalendarPicker({ value, min: from, max = '2100-12-31', onSelect }: {
  value: string;
  min?: string;
  max?: string;
  onSelect: (date: string) => void;
}) {
  const { t, locale } = useTranslation();
  const min = from ?? '2000-01-01';
  const today = todayIso();
  // With nothing chosen, an end date opens on the month its range starts.
  const first = value || from || today;
  const [month, setMonth] = useState((first < min ? min : first > max ? max : first).slice(0, 7));
  const [choosingMonth, setChoosingMonth] = useState(false);
  const year = month.slice(0, 4);
  const weekStart = firstWeekday(locale);
  const format = (date: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
  // 4 January 2026 is a Sunday.
  const weekdays = Array.from({ length: 7 }, (_, i) => format(`2026-01-${String(4 + weekStart + i).padStart(2, '0')}`, { weekday: 'short' }));

  const minMonth = min.slice(0, 7);
  const maxMonth = max.slice(0, 7);
  const within = (next: string) => (next < minMonth ? minMonth : next > maxMonth ? maxMonth : next);

  // Steps by a month, or by a year while choosing the month.
  const arrow = (by: -1 | 1) => {
    const disabled = choosingMonth
      ? (by < 0 ? year <= min.slice(0, 4) : year >= max.slice(0, 4))
      : (by < 0 ? month <= minMonth : month >= maxMonth);
    const label = choosingMonth
      ? (by < 0 ? 'datePicker.previousYear' : 'datePicker.nextYear')
      : (by < 0 ? 'datePicker.previousMonth' : 'datePicker.nextMonth');
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(label)}
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={8}
        onPress={() => setMonth(within(shiftMonth(month, choosingMonth ? by * 12 : by)))}
        style={[styles.arrow, disabled && styles.disabled]}
      >
        <Ionicons name={by < 0 ? 'chevron-back' : 'chevron-forward'} size={20} color={fg(colors.primaryDeep) as string} />
      </Pressable>
    );
  };

  return (
    <View style={styles.calendar}>
      <View style={styles.header}>
        {arrow(-1)}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('datePicker.chooseMonth')}
          accessibilityState={{ expanded: choosingMonth }}
          onPress={() => setChoosingMonth(!choosingMonth)}
          style={styles.titleButton}
        >
          <Text style={styles.title}>{choosingMonth ? year : format(`${month}-01`, { month: 'long', year: 'numeric' })}</Text>
          <Ionicons name={choosingMonth ? 'caret-up' : 'caret-down'} size={12} color={fg(colors.muted) as string} />
        </Pressable>
        {arrow(1)}
      </View>

      {choosingMonth ? (
        <View style={styles.months}>
          {Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`).map((option) => {
            const disabled = option < minMonth || option > maxMonth;
            const picked = option === month;
            return (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityLabel={format(`${option}-01`, { month: 'long', year: 'numeric' })}
                accessibilityState={{ selected: picked, disabled }}
                disabled={disabled}
                onPress={() => {
                  setMonth(option);
                  setChoosingMonth(false);
                }}
                style={styles.month}
              >
                <View style={[styles.monthFill, picked && accent.picked, disabled && styles.disabled]}>
                  <Text style={[styles.text, picked && accent.pickedText]}>{format(`${option}-01`, { month: 'short' })}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View>
          <View style={styles.week}>
            {weekdays.map((name) => <Text key={name} style={styles.weekday} numberOfLines={1}>{name}</Text>)}
          </View>
          {monthWeeks(month, weekStart).map((week, index) => (
            <View key={index} style={styles.week}>
              {week.map((day, column) => {
                if (!day) return <View key={column} style={styles.cell} />;
                const disabled = day < min || day > max;
                const picked = day === value;
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="button"
                    accessibilityLabel={format(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    accessibilityState={{ selected: picked, disabled }}
                    disabled={disabled}
                    onPress={() => onSelect(day)}
                    style={[styles.cell, styles.day, day === today && styles.today, picked && accent.picked]}
                  >
                    <Text style={[styles.text, disabled && styles.disabled, picked && accent.pickedText]}>{Number(day.slice(8))}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}

      {today >= min && today <= max ? (
        <Pressable accessibilityRole="button" onPress={() => onSelect(today)} style={styles.todayButton}>
          <Text style={styles.todayText}>{t('datePicker.today')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** The accent colour, the same in light and dark. */
const accent = StyleSheet.create({
  picked: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickedText: { color: colors.white, fontFamily: 'Inter_700Bold' },
});

const styles = themed(StyleSheet.create({
  calendar: { width: '100%' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  arrow: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titleButton: { flex: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  title: { fontSize: 16, color: colors.ink, textTransform: 'capitalize', fontFamily: 'Inter_700Bold' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 11, color: colors.muted, textTransform: 'capitalize', fontFamily: 'Inter_600SemiBold' },
  cell: { flex: 1, height: 42 },
  day: { alignItems: 'center', justifyContent: 'center', borderRadius: 21, borderWidth: 1, borderColor: 'transparent' },
  today: { borderColor: colors.primaryDeep },
  text: { fontSize: 14, color: colors.ink, textTransform: 'capitalize', fontFamily: 'Inter_400Regular' },
  months: { flexDirection: 'row', flexWrap: 'wrap' },
  month: { width: '33.33%', padding: 4 },
  monthFill: { height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: colors.line },
  disabled: { opacity: 0.3 },
  todayButton: { alignSelf: 'center', paddingVertical: 10, paddingHorizontal: 20, marginTop: 4 },
  todayText: { fontSize: 14, color: colors.primaryDeep, fontFamily: 'Inter_700Bold' },
}));
