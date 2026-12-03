import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda, type ColorTokens } from '@/theme/onda';

export type CategoryTone = keyof ColorTokens['category'];

type CategoryCardProps = {
  label: string;
  icon: LucideIcon;
  /** Cor da categoria: fundo pastel e ícone vibrante (category/<tom>/bg e /icon). */
  tone: CategoryTone;
  selected: boolean;
  /** Dentro de uma folha (bg/surface), o cartão não selecionado usa bg/canvas. */
  onSheet?: boolean;
  onPress: () => void;
};

/** Largura fixa: numa faixa que rola até a borda da tela aparecem 2 e meio (Figma). */
export const CATEGORY_CARD_WIDTH = 136;

/** CategoryCard do Onda: seletor de categoria com a imagem (ícone colorido) acima do nome. */
export function CategoryCard({ label, icon: Icon, tone, selected, onSheet = false, onPress }: CategoryCardProps) {
  const { color } = useOnda();
  const c = color.category[tone];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.root,
        selected
          ? { backgroundColor: color.bg.brandSubtle, borderColor: color.border.brand }
          : { backgroundColor: onSheet ? color.bg.canvas : color.bg.surface, borderColor: 'transparent' },
        pressed && !selected && { backgroundColor: color.bg.subtle },
      ]}>
      <View style={[styles.image, { backgroundColor: c.bg }]}>
        <Icon color={c.icon} size={32} />
      </View>
      <Text style={[text.label.medium, styles.label, { color: color.text.primary }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    width: CATEGORY_CARD_WIDTH,
    padding: space.sm,
    gap: space.xs,
    borderRadius: radius.lg,
    borderWidth: 2,
    alignItems: 'center',
  },
  image: {
    alignSelf: 'stretch',
    height: 56,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
