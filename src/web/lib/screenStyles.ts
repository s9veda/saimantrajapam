import { StyleSheet } from 'react-native';
import { colors } from '@/lib/theme';
import { themed } from '@saicommons/drawer';

export const screenStyles = themed(StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
  },
  gradientBg: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.primary,
    textAlign: 'center',
    fontFamily: 'Inter_700Bold',
  },
  errorBanner: {
    padding: 16,
    backgroundColor: colors.errorBg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.errorLine,
    margin: 20,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    textAlign: 'center',
    fontFamily: 'Inter_400Regular',
  },
}));
