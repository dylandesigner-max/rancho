import { StyleSheet, View } from 'react-native';

import type { CategoryTone } from './category-card';
import { radius, space, useOnda } from '@/theme/onda';

type CategoryBarProps = {
  /** Fatias do maior para o menor gasto; `value` em qualquer unidade (ex.: centavos). */
  segments: { tone: CategoryTone; value: number }[];
};

/**
 * CategoryBar do Onda: barra de 12 com uma fatia por categoria (category/<tom>/icon), largura
 * proporcional ao valor, 2 de respiro entre fatias e cantos radius/full.
 */
export function CategoryBar({ segments }: CategoryBarProps) {
  const { color } = useOnda();
  return (
    <View style={styles.root} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {segments.map((s) => (
        <View
          key={s.tone}
          // Fatia mínima de 4 para a categoria pequena continuar visível.
          style={{ flexGrow: s.value, flexBasis: 0, minWidth: 4, backgroundColor: color.category[s.tone].icon }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    height: 12,
    gap: space['3xs'],
    borderRadius: radius.full,
    overflow: 'hidden',
  },
});
