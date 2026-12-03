import Beef from 'lucide-react-native/icons/beef';
import Carrot from 'lucide-react-native/icons/carrot';
import Croissant from 'lucide-react-native/icons/croissant';
import CupSoda from 'lucide-react-native/icons/cup-soda';
import Milk from 'lucide-react-native/icons/milk';
import Package from 'lucide-react-native/icons/package';
import SoapDispenserDroplet from 'lucide-react-native/icons/soap-dispenser-droplet';
import SprayCan from 'lucide-react-native/icons/spray-can';
import Wheat from 'lucide-react-native/icons/wheat';
import type { LucideIcon } from 'lucide-react-native';
import { ScrollView, StyleSheet } from 'react-native';

import { CategoryCard } from '@/components/onda';
import { CATEGORIES, type Category, type CategoryKey } from '@/lib/categories';
import { space } from '@/theme/onda';

// Seletor de categoria (Figma: CategoryCard): faixa que rola para o lado, até a borda da tela.

export const CATEGORY_ICONS: Record<CategoryKey, LucideIcon> = {
  hortifruti: Carrot,
  carnes: Beef,
  laticinios: Milk,
  padaria: Croissant,
  mercearia: Wheat,
  bebidas: CupSoda,
  limpeza: SprayCan,
  higiene: SoapDispenserDroplet,
  outros: Package,
};

type SeletorProps = {
  value: CategoryKey;
  onChange: (key: CategoryKey) => void;
  /** Dentro de uma folha: cartões em bg/canvas. */
  onSheet?: boolean;
  /** Ordem dos cartões (padrão: a do mercado). */
  order?: Category[];
};

export function SeletorDeCategoria({ value, onChange, onSheet = false, order = CATEGORIES }: SeletorProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      // Sai do recuo da tela: os cartões vão até a borda e o meio cartão sugere que rola.
      style={styles.bleed}
      contentContainerStyle={styles.content}
      accessibilityRole="radiogroup"
      keyboardShouldPersistTaps="handled">
      {order.map((c) => (
        <CategoryCard
          key={c.key}
          label={c.label}
          icon={CATEGORY_ICONS[c.key]}
          tone={c.key}
          selected={c.key === value}
          onSheet={onSheet}
          onPress={() => onChange(c.key)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: {
    marginHorizontal: -space.xl,
    flexGrow: 0,
  },
  content: {
    paddingHorizontal: space.xl,
    gap: space.xs,
  },
});
