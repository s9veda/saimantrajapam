import React, { useState } from 'react';
import { Image, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { DateInput } from '@/components/DateInput';
import { FormInput } from '@/components/FormInput';
import { InitiativeCard } from '@/components/InitiativeCard';
import { InitiativeChips } from '@/components/InitiativeChips';
import { Modal } from '@/components/Modal';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { useTranslation } from '@/i18n';
import { clampDate, todayIso } from '@/lib/date';
import { entryDates, GENERAL_ID, initiativeName } from '@/lib/initiatives';
import { colors } from '@/lib/theme';
import { fg, themed, bg } from '@saicommons/drawer';

export default function DashboardScreen() {
  const { t } = useTranslation();
  const { loading, error, refreshData, submitJapam, initiatives, active, selected, choose, defaultId, setDefault } = useApp();
  const { height } = useWindowDimensions();
  const { user } = useAuth();
  const [showSubmit, setShowSubmit] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [count, setCount] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  /** Chosen in the dialog, for that entry only. */
  const [dialogId, setDialogId] = useState<string | null>(null);

  // With only General there is nothing to choose between, and the screen stays as it was.
  const several = active.some((one) => one.id !== GENERAL_ID);
  const today = todayIso();
  // An empty list means it could not be read, so entries are still offered.
  const noneOpen = initiatives.length > 0 && active.length === 0;
  const target = active.find((one) => one.id === dialogId) ?? selected;
  const range = entryDates(target, today);
  // The date picked earlier may fall outside the initiative chosen since.
  const entryDate = clampDate(date, range.min, range.max);
  const max = target?.max_per_day ?? null;
  const maxHint = max === null ? '' : t('initiatives.maxHint').replace('{max}', max.toLocaleString());

  const openSubmit = () => {
    setDate(todayIso());
    setSubmitError('');
    setDialogId(null);
    setShowSubmit(true);
  };

  const handleSubmit = async () => {
    const digits = count.trim();
    const parsed = Number(digits);
    if (!entryDate || !/^\d+$/.test(digits) || !Number.isSafeInteger(parsed)) {
      setSubmitError(t('submit.required'));
      return;
    }
    if (entryDate > todayIso()) {
      setSubmitError(t('submit.dateFuture'));
      return;
    }
    if (max !== null && parsed > max) {
      setSubmitError(maxHint);
      return;
    }
    setSubmitError('');
    setSubmitting(true);
    const result = await submitJapam(entryDate, parsed, target?.id);
    setSubmitting(false);
    if (result.success) {
      setCount('');
      setShowSubmit(false);
    } else {
      setSubmitError(result.error || t('submit.required'));
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refreshData} colors={[colors.primary]} />}
        contentContainerStyle={styles.content}
      >
        <LinearGradient colors={[bg(colors.paper), bg(colors.paper)]} style={styles.gradient}>
          <Card style={styles.photoCard} padding={0}>
            <Image source={require('../../assets/bg.jpg')} style={styles.photo} resizeMode="cover" />
          </Card>

          {/* Every count on this screen belongs to one initiative; there is no combined total. */}
          {active.length ? (
            <View style={styles.initiatives} accessibilityRole={several ? 'radiogroup' : undefined}>
              {active.map((one) => (
                <InitiativeCard
                  key={one.id}
                  initiative={one}
                  today={today}
                  alone={active.length === 1}
                  selected={active.length > 1 && one.id === selected?.id}
                  onPress={() => choose(one.id)}
                  isDefault={one.id === defaultId}
                  onToggleDefault={() => setDefault(one.id === defaultId ? null : one.id)}
                />
              ))}
            </View>
          ) : null}

          {noneOpen ? <Text style={styles.hint}>{t('initiatives.noneOpen')}</Text> : (
            <>
              {user ? (
                <View style={styles.userRow}>
                  <Ionicons name="person-circle-outline" size={22} color={fg(colors.primary)} />
                  <Text style={styles.userText}>{t('submit.submittingAs')} {user.name}</Text>
                </View>
              ) : (
                <Text style={styles.hint}>{t('submit.hintAnonymous')}</Text>
              )}
              <Button variant="primary" size="lg" onPress={openSubmit} style={styles.submitButton}>
                <Ionicons name="add-circle-outline" size={20} color={fg(colors.white)} />
                {t('dashboard.submitJapam')}
              </Button>
            </>
          )}

          {error && !loading ? (
            <View style={styles.errorBanner}>
              <Text style={styles.errorText}>{t('errors.loadFailed')}</Text>
              <Button variant="outline" size="sm" onPress={refreshData}>{t('errors.retry')}</Button>
            </View>
          ) : null}
        </LinearGradient>
      </ScrollView>

      <Modal
        visible={showSubmit}
        onClose={() => setShowSubmit(false)}
        title={t('submit.title')}
        actionButton={{ title: t('submit.button'), onPress: handleSubmit, loading: submitting }}
        message={submitError}
        messageType="error"
      >
        <ScrollView style={{ maxHeight: height * 0.55 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.submitIdentity}>
            {t('submit.loggingInAs').replace('{name}', user?.name ?? t('submit.anonymousUser'))}
          </Text>
          {several && target ? (
            <>
              <Text style={styles.pickerLabel}>{t('initiatives.choose')}</Text>
              <InitiativeChips
                options={active.map((one) => ({ id: one.id, name: initiativeName(one, t) }))}
                value={target.id}
                onChange={(id) => {
                  setSubmitError('');
                  setDialogId(id);
                }}
              />
            </>
          ) : null}
          <DateInput label={t('submit.dateLabel')} value={entryDate} onChange={setDate} required minDate={range.min} maxDate={range.max} />
          <FormInput
            label={t('submit.countLabel')}
            value={count}
            onChangeText={setCount}
            placeholder={t('submit.countPlaceholder')}
            keyboardType="numeric"
            required
          />
          {maxHint && submitError !== maxHint ? <Text style={styles.hint}>{maxHint}</Text> : null}
        </ScrollView>
      </Modal>
    </View>
  );
}

const styles = themed(StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { flexGrow: 1 },
  gradient: { flex: 1, padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center' },
  photoCard: { overflow: 'hidden' },
  photo: { width: '100%', height: 200 },
  userRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  userText: { fontSize: 14, color: colors.ink },
  hint: { textAlign: 'center', fontSize: 13, color: colors.muted },
  submitIdentity: { fontSize: 14, color: colors.ink, marginBottom: 16 },
  submitButton: { alignSelf: 'stretch' },
  initiatives: { gap: 12 },
  pickerLabel: { fontSize: 14, color: colors.ink, fontFamily: 'Inter_400Regular' },
  errorBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 12, borderRadius: 10, backgroundColor: colors.errorBg },
  errorText: { color: colors.error, fontSize: 14, flexShrink: 1 },
}));
