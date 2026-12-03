import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, text, useOnda } from '@/theme/onda';

export type CalendarDayState = 'default' | 'today' | 'selected' | 'outside';

type CalendarDayProps = {
  day: number;
  state: CalendarDayState;
  /** Tem compra agendada: ponto embaixo do número. */
  scheduled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
};

/**
 * CalendarDay do Onda: dia do calendário da Agenda (44 × 44). Hoje em text/brand; selecionado em
 * círculo bg/brand; dia de outro mês em text/disabled. Ponto bg/accent = compra agendada.
 */
export function CalendarDay({ day, state, scheduled, accessibilityLabel, onPress }: CalendarDayProps) {
  const { color } = useOnda();
  const selected = state === 'selected';
  const strong = selected || state === 'today';
  const fg =
    state === 'selected'
      ? color.text.onBrand
      : state === 'today'
        ? color.text.brand
        : state === 'outside'
          ? color.text.disabled
          : color.text.primary;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
      style={[styles.root, selected && { backgroundColor: color.bg.brand }]}>
      <Text style={[strong ? text.label.large : text.body.medium, { color: fg }]}>{day}</Text>
      <View
        style={[styles.dot, { backgroundColor: scheduled ? (selected ? color.text.onBrand : color.bg.accent) : 'transparent' }]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: radius.full,
  },
});
