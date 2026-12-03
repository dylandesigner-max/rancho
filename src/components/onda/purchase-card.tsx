import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

import { Badge, type BadgeStatus } from './badge';
import { ProgressBar } from './progress-bar';
import { noWebTouchCallout } from './web-styles';

type PurchaseCardProps = {
  name: string;
  detail: string;
  status: BadgeStatus;
  /** Barra do orçamento (só em andamento): gasto / orçamento. */
  progress?: { value: number; tone: 'accent' | 'warning' | 'danger' };
  onPress: () => void;
  /** Segurar: opções da compra. */
  onLongPress?: () => void;
};

/** PurchaseCard do Onda: nome + selo, detalhe e, em andamento, a barra do orçamento. */
export function PurchaseCard({ name, detail, status, progress, onPress, onLongPress }: PurchaseCardProps) {
  const { color } = useOnda();

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={450}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${detail}`}
      accessibilityHint={onLongPress ? 'Segure para ver as opções' : undefined}
      accessibilityActions={onLongPress ? [{ name: 'longpress', label: 'Opções' }] : undefined}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'longpress') onLongPress?.();
      }}
      style={({ pressed }) => [
        styles.root,
        noWebTouchCallout,
        { backgroundColor: pressed ? color.bg.subtle : color.bg.surface },
      ]}>
      <View style={styles.top}>
        <Text style={[text.heading.small, styles.name, { color: color.text.primary }]} numberOfLines={1}>
          {name}
        </Text>
        <Badge status={status} />
      </View>
      <Text style={[text.body.small, { color: color.text.secondary }]}>{detail}</Text>
      {progress ? <ProgressBar value={progress.value} tone={progress.tone} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    padding: space.md,
    gap: space.xs,
    borderRadius: radius.lg,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  name: {
    flex: 1,
  },
});
