import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import { fg, themed, type Center } from '@saicommons/drawer';
import { DateInput } from './DateInput';
import { FormInput } from './FormInput';
import { InitiativeChips } from './InitiativeChips';
import { Modal } from './Modal';
import { useTranslation } from '@/i18n';
import { GENERAL_ID, toForm, toInput, type InitiativeForm } from '@/lib/initiatives';
import { colors } from '@/lib/theme';
import { api } from '@/services/api';
import type { Initiative } from '@/types';

/** Creates an initiative, or edits `initiative`. Mounted only while open. */
export function InitiativeFormModal({ initiative, centers, isAdmin, onClose, onSaved }: {
  initiative: Initiative | null;
  /** The centers the person may choose. */
  centers: Center[];
  isAdmin: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { height } = useWindowDimensions();
  const general = initiative?.id === GENERAL_ID;
  const [form, setForm] = useState(() => toForm(initiative, isAdmin ? null : centers[0]?.id ?? null));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof InitiativeForm>(key: K, value: InitiativeForm[K]) => {
    setError('');
    setForm((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (busy) return;
    const result = toInput(form, { general, centerRequired: !isAdmin });
    if ('error' in result) {
      setError(t(`initiatives.${result.error}`));
      return;
    }
    setError('');
    setBusy(true);
    const saved = await (initiative ? api.updateInitiative(initiative.id, result.input) : api.createInitiative(result.input));
    setBusy(false);
    if (saved.ok) onSaved();
    else setError(saved.error);
  };

  const centerChoices = [
    ...(isAdmin ? [{ id: null as number | null, name: t('initiatives.noCenter') }] : []),
    ...centers,
  ];

  return (
    <Modal
      visible
      onClose={onClose}
      title={t(initiative ? 'initiatives.edit' : 'initiatives.add')}
      actionButton={{ title: t('initiatives.save'), onPress: () => void save(), loading: busy }}
      message={error}
    >
      <ScrollView style={{ maxHeight: height * 0.55 }} keyboardShouldPersistTaps="handled">
        <FormInput label={t('initiatives.name')} value={form.name} onChangeText={(value) => set('name', value)} />
        <FormInput label={t('initiatives.description')} value={form.description} onChangeText={(value) => set('description', value)} />
        {general ? null : (
          <>
            {(['start_date', 'end_date'] as const).map((key) => (
              <DateInput
                key={key}
                label={t(key === 'start_date' ? 'initiatives.startDate' : 'initiatives.endDate')}
                value={form[key]}
                onChange={(value) => set(key, value)}
                minDate={key === 'end_date' ? form.start_date || undefined : undefined}
                maxDate="2100-12-31"
                onClear={() => set(key, '')}
                clearLabel={t('initiatives.clearDate')}
              />
            ))}
          </>
        )}
        <FormInput label={t('initiatives.goal')} value={form.goal} onChangeText={(value) => set('goal', value)} keyboardType="numeric" />
        <FormInput label={t('initiatives.maxPerDay')} value={form.max_per_day} onChangeText={(value) => set('max_per_day', value)} keyboardType="numeric" />
        {general ? null : (
          <>
            <Text style={styles.label}>{t('initiatives.center')}</Text>
            <InitiativeChips options={centerChoices} value={form.center_id} onChange={(id) => set('center_id', id)} />
          </>
        )}
        <View style={styles.switchRow}>
          <Text style={styles.label}>{t('initiatives.archived')}</Text>
          <Switch
            value={form.archived}
            onValueChange={(value) => set('archived', value)}
            accessibilityLabel={t('initiatives.archived')}
            trackColor={{ true: fg(colors.primary) as string }}
          />
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = themed(StyleSheet.create({
  label: { fontSize: 14, color: colors.ink, fontFamily: 'Inter_400Regular', flexShrink: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
}));
