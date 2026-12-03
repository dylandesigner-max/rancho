import Plus from 'lucide-react-native/icons/plus';
import { Pressable, StyleSheet, Text } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

type ChipProps = {
  label: string;
  onPress: () => void;
  /**
   * suggestion = "+ Tomate" (um toque adiciona, Montagem). default/selected = opção que liga e
   * desliga (ex.: lembretes da Agenda).
   */
  variant?: 'suggestion' | 'default' | 'selected';
  /** Dentro de uma folha (bg/surface), o chip desligado usa bg/canvas. */
  onSheet?: boolean;
};

/** Chip do Onda (pílula de 36). */
export function Chip({ label, onPress, variant = 'suggestion', onSheet = false }: ChipProps) {
  const { color } = useOnda();
  if (variant === 'suggestion') {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Adicionar ${label}`}
        style={({ pressed }) => [
          styles.root,
          styles.suggestion,
          { backgroundColor: pressed ? color.bg.subtle : color.bg.brandSubtle },
        ]}>
        <Plus color={color.icon.brand} size={16} strokeWidth={2.5} />
        <Text style={[text.label.medium, { color: color.text.primary }]}>{label}</Text>
      </Pressable>
    );
  }
  const selected = variant === 'selected';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={[
        styles.root,
        styles.toggle,
        { backgroundColor: selected ? color.bg.brand : onSheet ? color.bg.canvas : color.bg.surface },
      ]}>
      <Text style={[text.label.medium, { color: selected ? color.text.onBrand : color.text.primary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space['2xs'],
    borderRadius: radius.full,
  },
  suggestion: {
    paddingLeft: space.xs,
    paddingRight: space.sm,
  },
  toggle: {
    paddingHorizontal: space.sm,
  },
});
