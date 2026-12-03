import Plus from 'lucide-react-native/icons/plus';
import { Pressable, StyleSheet, Text } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

type ChipProps = {
  label: string;
  onPress: () => void;
};

/** Chip do Onda, variante Suggestion: sugestão de item ("+ Tomate"); um toque adiciona. */
export function Chip({ label, onPress }: ChipProps) {
  const { color } = useOnda();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Adicionar ${label}`}
      style={({ pressed }) => [styles.root, { backgroundColor: pressed ? color.bg.subtle : color.bg.brandSubtle }]}>
      <Plus color={color.icon.brand} size={16} strokeWidth={2.5} />
      <Text style={[text.label.medium, { color: color.text.primary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space['2xs'],
    paddingLeft: space.xs,
    paddingRight: space.sm,
    borderRadius: radius.full,
  },
});
