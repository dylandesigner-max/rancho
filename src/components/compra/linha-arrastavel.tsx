import type { LucideIcon } from 'lucide-react-native';
import { useRef, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { space, text, useOnda } from '@/theme/onda';

// Arrastar um item para a esquerda no mercado mostra ações rápidas
// (Figma: V2 · 10 · No mercado → Arrastar). Só uma linha fica aberta por vez.

export type AcaoRapida = {
  label: string;
  icon: LucideIcon;
  tone: 'brand' | 'danger';
  onPress: () => void;
};

const ACTION_WIDTH = 72;
let openRow: SwipeableMethods | null = null;
let lastDragAt = 0;

/**
 * Envolve o toque da linha: soltar um arrasto não conta como toque, e com uma linha aberta
 * o toque só fecha ela (Figma: "tocar fora fecha").
 */
export function semArrasto(fn: () => void) {
  return () => {
    if (Date.now() - lastDragAt < 400) return;
    if (openRow) {
      openRow.close();
      return;
    }
    fn();
  };
}

export function LinhaArrastavel({ actions, children }: { actions: AcaoRapida[]; children: ReactNode }) {
  const { color } = useOnda();
  const ref = useRef<SwipeableMethods>(null);

  return (
    <ReanimatedSwipeable
      ref={ref}
      friction={1.5}
      overshootRight={false}
      rightThreshold={ACTION_WIDTH / 2}
      onSwipeableOpenStartDrag={() => {
        lastDragAt = Date.now();
      }}
      onSwipeableCloseStartDrag={() => {
        lastDragAt = Date.now();
      }}
      onSwipeableWillOpen={() => {
        if (openRow && openRow !== ref.current) openRow.close();
        openRow = ref.current;
      }}
      onSwipeableClose={() => {
        if (openRow === ref.current) openRow = null;
      }}
      // O contêiner das ações é row-reverse: invertemos para a ordem do Figma (a última fica na borda).
      renderRightActions={(_progress, _translation, methods) =>
        [...actions].reverse().map((a) => {
          const look =
            a.tone === 'brand'
              ? { bg: color.bg.brand, fg: color.text.onBrand }
              : { bg: color.bg.danger, fg: color.text.onDanger };
          return (
            <Pressable
              key={a.label}
              onPress={() => {
                if (openRow === ref.current) openRow = null;
                methods.close();
                a.onPress();
              }}
              accessibilityRole="button"
              accessibilityLabel={a.label}
              style={[styles.action, { backgroundColor: look.bg }]}>
              <a.icon color={look.fg} size={20} />
              <Text style={[text.label.small, { color: look.fg }]}>{a.label}</Text>
            </Pressable>
          );
        })
      }>
      {children}
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  action: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space['3xs'],
  },
});
