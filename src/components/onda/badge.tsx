import { StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

export type BadgeStatus = 'scheduled' | 'inProgress' | 'done';

const LABELS: Record<BadgeStatus, string> = {
  scheduled: 'Agendada',
  inProgress: 'Em andamento',
  done: 'Finalizada',
};

/** Badge do Onda: selo da situação da compra (pílula, Label/Small). */
export function Badge({ status }: { status: BadgeStatus }) {
  const { color } = useOnda();
  const look = {
    scheduled: { bg: color.bg.brandSubtle, fg: color.text.primary },
    inProgress: { bg: color.bg.accentSubtle, fg: color.text.accent },
    done: { bg: color.bg.subtle, fg: color.text.secondary },
  }[status];

  return (
    <View style={[styles.root, { backgroundColor: look.bg }]}>
      <Text style={[text.label.small, { color: look.fg }]}>{LABELS[status]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: space.xs,
    paddingVertical: space['3xs'],
    borderRadius: radius.full,
  },
});
