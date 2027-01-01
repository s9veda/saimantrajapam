import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { themed } from '@saicommons/drawer';
import { colors } from '@/lib/theme';

/** One choice among a few, wrapping onto more lines as needed. */
export function InitiativeChips<T extends string | number | null>({ options, value, onChange }: {
  options: { id: T; name: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = value === option.id;
        return (
          <Pressable
            key={option.id ?? 'none'}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            // react-native-web reads only this one.
            aria-checked={selected}
            onPress={() => onChange(option.id)}
            style={[styles.chip, selected && styles.chipSelected]}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>{option.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 16 },
  chip: { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primaryTint },
  text: { fontSize: 13, color: colors.ink, fontFamily: 'Inter_400Regular' },
  textSelected: { fontFamily: 'Inter_700Bold' },
}));
