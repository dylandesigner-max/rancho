import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { space, text, useOnda } from '@/theme/onda';

type TabBarProps = {
  /** Os TabBarItem. */
  children: ReactNode;
  /** Área segura de baixo (indicador do iPhone), somada ao respiro de 8. */
  bottomInset: number;
};

/**
 * Altura da TabBar sem a área segura: contorno 1 + item (8 + ícone 32 + 4 + rótulo 16 + 4) + 8.
 * Usada por quem flutua sobre as abas (ex.: UpdateBanner).
 */
export const TAB_BAR_HEIGHT = 1 + space.xs + 32 + space['2xs'] + text.label.small.lineHeight + space['2xs'] + space.xs;

/** TabBar do Onda: barra inferior em bg/surface com contorno de 1 em cima (border/default). */
export function TabBar({ children, bottomInset }: TabBarProps) {
  const { color } = useOnda();
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.root,
        { backgroundColor: color.bg.surface, borderTopColor: color.border.default, paddingBottom: space.xs + bottomInset },
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingHorizontal: space.xs,
  },
});
