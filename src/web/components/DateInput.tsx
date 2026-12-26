import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Modal } from './Modal';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/lib/theme';
import { adjustDate, clampDate, daysInMonth, todayIso } from '@/lib/date';
import { useTranslation } from '@/i18n';
import { fg, themed } from '@saicommons/drawer';

interface DateInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  maxDate?: string;
}

export function DateInput({
  label,
  value,
  onChange,
  required = false,
  maxDate,
}: DateInputProps) {
  const { t, locale } = useTranslation();
  const [showModal, setShowModal] = useState(false);
  const [pickerDate, setPickerDate] = useState(value || todayIso());
  const minimum = '2000-01-01';
  const maximum = maxDate || todayIso();
  const [year, month, day] = pickerDate.split('-').map(Number);

  const handleConfirm = () => {
    onChange(pickerDate);
    setShowModal(false);
  };

  const displayValue = value || t('datePicker.selectDate');

  const openPicker = () => {
    setPickerDate(clampDate(value || todayIso(), minimum, maximum));
    setShowModal(true);
  };

  const changeDate = (field: 'year' | 'month' | 'day', amount: number) => {
    setPickerDate((current) => adjustDate(current, field, amount, minimum, maximum));
  };
  const maxDay = daysInMonth(year, month);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {label} {required && <Text style={styles.required}>*</Text>}
      </Text>
      <TouchableOpacity
        style={styles.selectButton}
        onPress={openPicker}
        activeOpacity={0.8}
      >
        <Text style={[
          styles.selectText,
          value ? styles.selectTextSelected : styles.selectTextPlaceholder
        ]}>
          {displayValue}
        </Text>
        <Ionicons name="calendar" size={20} color={fg(colors.muted)} />
      </TouchableOpacity>

      <Modal
        visible={showModal}
        onClose={() => setShowModal(false)}
        title={label}
        actionButton={{ title: t('datePicker.done'), onPress: handleConfirm, variant: 'primary' }}
      >
        <View style={styles.pickerContainer}>
          <View style={styles.pickerRow}>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerLabel}>{t('datePicker.year')}</Text>
              <View style={styles.pickerButtons}>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => changeDate('year', -1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('datePicker.year')} −1`}
                  disabled={year <= Number(minimum.slice(0, 4))}
                >
                  <Ionicons name="chevron-up" size={24} color={fg(colors.saffron)} />
                </TouchableOpacity>
                <Text style={styles.pickerValue}>{year}</Text>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => changeDate('year', 1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('datePicker.year')} +1`}
                  disabled={year >= Number(maximum.slice(0, 4))}
                >
                  <Ionicons name="chevron-down" size={24} color={fg(colors.saffron)} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerLabel}>{t('datePicker.month')}</Text>
              <View style={styles.pickerButtons}>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => changeDate('month', -1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('datePicker.month')} −1`}
                >
                  <Ionicons name="chevron-up" size={24} color={fg(colors.saffron)} />
                </TouchableOpacity>
                <Text style={styles.pickerValue}>{new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2020, month - 1, 1)))}</Text>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => changeDate('month', 1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('datePicker.month')} +1`}
                >
                  <Ionicons name="chevron-down" size={24} color={fg(colors.saffron)} />
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerLabel}>{t('datePicker.day')}</Text>
              <View style={styles.pickerButtons}>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => changeDate('day', -1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('datePicker.day')} −1`}
                  disabled={day <= 1}
                >
                  <Ionicons name="chevron-up" size={24} color={fg(colors.saffron)} />
                </TouchableOpacity>
                <Text style={styles.pickerValue}>{String(day).padStart(2, '0')}</Text>
                <TouchableOpacity
                  style={styles.pickerButton}
                  onPress={() => changeDate('day', 1)}
                  accessibilityRole="button"
                  accessibilityLabel={`${t('datePicker.day')} +1`}
                  disabled={day >= maxDay}
                >
                  <Ionicons name="chevron-down" size={24} color={fg(colors.saffron)} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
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
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 0,
    elevation: 0,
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
  pickerContainer: {
    padding: 16,
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  pickerColumn: {
    alignItems: 'center',
    flex: 1,
  },
  pickerLabel: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 8,
    fontFamily: 'Inter_400Regular',
  },
  pickerButtons: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
  },
  pickerButton: {
    padding: 8,
    minWidth: 48,
    alignItems: 'center',
  },
  pickerValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.ink,
    fontFamily: 'Inter_700Bold',
    minWidth: 60,
    textAlign: 'center',
  },
}));