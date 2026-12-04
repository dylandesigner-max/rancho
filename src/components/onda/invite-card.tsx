import { StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

import { Avatar } from './avatar';
import { Button } from './button';

type InviteCardProps = {
  /** Quem convidou (para a inicial do avatar). */
  from: string;
  title: string;
  detail: string;
  onAccept: () => void;
  onDecline: () => void;
  /** Enquanto responde: botões bloqueados, spinner no que foi tocado. */
  busy?: 'accept' | 'decline' | null;
};

/** InviteCard do Onda (Figma 241:167): convite recebido com Recusar e Aceitar lado a lado. */
export function InviteCard({ from, title, detail, onAccept, onDecline, busy = null }: InviteCardProps) {
  const { color } = useOnda();
  return (
    <View style={[styles.root, { backgroundColor: color.bg.surface, borderColor: color.border.brand }]}>
      <View style={styles.top}>
        <Avatar name={from} />
        <View style={styles.texts}>
          <Text style={[text.label.large, { color: color.text.primary }]}>{title}</Text>
          <Text style={[text.body.small, { color: color.text.secondary }]}>{detail}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button variant="ghost" label="Recusar" onPress={onDecline} disabled={busy != null} loading={busy === 'decline'} />
        </View>
        <View style={styles.action}>
          <Button label="Aceitar" onPress={onAccept} disabled={busy != null && busy !== 'accept'} loading={busy === 'accept'} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    padding: space.md,
    gap: space.md,
    borderRadius: radius.lg,
    borderWidth: 1,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.sm,
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  action: {
    flex: 1,
  },
});
