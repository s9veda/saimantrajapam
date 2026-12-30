import React from 'react';
import { Text, View, StyleSheet, Pressable, Modal as RNModal, KeyboardAvoidingView, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button } from './Button';
import { colors } from '@/lib/theme';
import { useTranslation } from '@/i18n';
import { fg, themed, bg } from '@saicommons/drawer';

interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  actionButton?: {
    title: string;
    onPress: () => void;
    loading?: boolean;
    variant?: 'primary' | 'outline';
  };
  message?: string;
  messageType?: 'error';
}

export function Modal({
  visible,
  onClose,
  title,
  children,
  actionButton,
  message,
  messageType = 'error',
}: ModalProps) {
  const { t } = useTranslation();
  if (!visible) return null;

  return (
    <RNModal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={t('datePicker.closeModal')} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalWrapper}
          keyboardVerticalOffset={0}
        >
          <LinearGradient
            colors={[bg(colors.surface), bg(colors.paper)]}
            style={styles.modalContent}
          >
            <Pressable style={styles.closeButton} onPress={onClose} accessibilityLabel={t('datePicker.close')}>
              <Text style={styles.closeButtonText}>×</Text>
            </Pressable>

            <Text style={styles.title}>{title}</Text>

            {children}

            {message ? (
              <Text style={[styles.message, { color: fg(messageType === 'error' ? colors.error : colors.muted) }]}>
                {message}
              </Text>
            ) : null}

            {actionButton && (
              <Button
                variant={actionButton.variant || 'primary'}
                size="md"
                loading={actionButton.loading}
                onPress={actionButton.onPress}
                style={styles.actionButton}
              >
                {actionButton.title}
              </Button>
            )}
          </LinearGradient>
        </KeyboardAvoidingView>
      </View>
    </RNModal>
  );
}

const styles = themed(StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(3, 7, 18, 0.35)',
  },
  modalWrapper: {
    width: '100%',
    maxWidth: 520,
  },
  modalContent: {
    borderRadius: 14,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.line,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.16,
    shadowRadius: 50,
    elevation: 8,
  },
  closeButton: {
    position: 'absolute',
    right: 14,
    top: 10,
    zIndex: 1,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 22,
    lineHeight: 22,
    color: colors.muted,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 6,
    fontFamily: 'Inter_700Bold',
  },
  message: {
    fontSize: 13,
    marginTop: 12,
    textAlign: 'center',
    fontFamily: 'Inter_400Regular',
  },
  actionButton: {
    marginTop: 16,
    width: '100%',
  },
}));