import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CalendarPicker } from './CalendarPicker';
import { Modal } from './Modal';
import { colors } from '@/lib/theme';
import { useTranslation } from '@/i18n';
import { fg, themed } from '@saicommons/drawer';

interface DateInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  maxDate?: string;
  minDate?: string;
  /** Offers to remove a chosen date, for optional ones. */
  onClear?: () => void;
  clearLabel?: string;
}

/** A date field that opens a calendar. Without `maxDate`, nothing after today can be chosen. */
export function DateInput({
  label,
  value,
  onChange,
  required = false,
  maxDate,
  minDate,
  onClear,
  clearLabel,
}: DateInputProps) {
  const { t, locale } = useTranslation();
  const [open, setOpen] = useState(false);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const shown = value
    ? new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${value}T00:00:00Z`))
    : t('datePicker.selectDate');

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {label} {required && <Text style={styles.required}>*</Text>}
      </Text>
      <TouchableOpacity
        style={styles.selectButton}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
      >
        <Text style={[styles.selectText, value ? styles.selectTextSelected : styles.selectTextPlaceholder]}>
          {shown}
        </Text>
        {value && onClear ? (
          <TouchableOpacity onPress={onClear} accessibilityRole="button" accessibilityLabel={clearLabel} hitSlop={8} style={styles.clear}>
            <Ionicons name="close-circle" size={20} color={fg(colors.muted)} />
          </TouchableOpacity>
        ) : null}
        <Ionicons name="calendar" size={20} color={fg(colors.muted)} />
      </TouchableOpacity>

      <Modal visible={open} onClose={() => setOpen(false)} title={label}>
        <CalendarPicker
          value={value}
          min={minDate}
          max={maxDate || today}
          onSelect={(date) => {
            onChange(date);
            setOpen(false);
          }}
        />
      </Modal>
    </View>
  );
}

const styles = themed(StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
  },
  required: {
    color: colors.error,
  },
  selectButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  selectText: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    flex: 1,
  },
  selectTextSelected: {
    color: colors.ink,
  },
  selectTextPlaceholder: {
    color: colors.muted,
  },
  clear: { marginRight: 10 },
}));
