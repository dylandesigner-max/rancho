import ArrowDown from 'lucide-react-native/icons/arrow-down';
import ArrowUp from 'lucide-react-native/icons/arrow-up';
import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import type { CategoryTone } from './category-card';
import { radius, space, text, useOnda } from '@/theme/onda';

export type CategoryTrend = 'up' | 'down' | 'neutral';

type CategoryRowProps = {
  label: string;
  icon: LucideIcon;
  tone: CategoryTone;
  /** Ex.: "3 itens · 31%". */
  detail: string;
  /** Valor já formatado. */
  amount: string;
  /** Comparação com a compra anterior; sem ela, a linha não mostra a comparação. */
  comparison?: { trend: CategoryTrend; label: string };
};

/**
 * CategoryRow do Onda: linha do dashboard por categoria. Imagem 40 em category/<tom>/bg com o
 * ícone em category/<tom>/icon; nome e detalhe; valor e comparação: up (gastou mais, text/danger),
 * down (gastou menos, text/success), neutral (text/secondary).
 */
export function CategoryRow({ label, icon: Icon, tone, detail, amount, comparison }: CategoryRowProps) {
  const { color } = useOnda();
  const c = color.category[tone];
  const trendColor =
    comparison?.trend === 'up' ? color.text.danger : comparison?.trend === 'down' ? color.text.success : color.text.secondary;
  const arrowColor = comparison?.trend === 'up' ? color.icon.danger : color.icon.brand;
  const Arrow = comparison?.trend === 'up' ? ArrowUp : comparison?.trend === 'down' ? ArrowDown : null;

  return (
    <View
      style={styles.root}
      accessible
      accessibilityLabel={`${label}, ${amount}, ${detail}${comparison ? `, ${comparison.label}` : ''}`}>
      <View style={[styles.image, { backgroundColor: c.bg }]}>
        <Icon color={c.icon} size={24} />
      </View>
      <View style={styles.texts}>
        <Text style={[text.label.large, { color: color.text.primary }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[text.body.small, { color: color.text.secondary }]}>{detail}</Text>
      </View>
      <View style={styles.values}>
        <Text style={[text.amount.small, { color: color.text.primary }]}>{amount}</Text>
        {comparison ? (
          <View style={styles.comparison}>
            {Arrow ? <Arrow color={arrowColor} size={14} /> : null}
            <Text style={[text.caption, { color: trendColor }]}>{comparison.label}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    gap: space.sm,
  },
  image: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: space['3xs'],
  },
  values: {
    alignItems: 'flex-end',
    gap: space['3xs'],
  },
  comparison: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space['3xs'],
  },
});
