import Check from 'lucide-react-native/icons/check';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import X from 'lucide-react-native/icons/x';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

import { Avatar } from './avatar';
import { IconButton } from './icon-button';

type PartnerRowProps = {
  name: string;
  /** E-mail ou situação ("Aguardando resposta", "Na compra"). */
  detail: string;
  /**
   * chevron = abre opções; selected/unselected = escolher para a compra (a linha inteira marca);
   * remove = X à direita (cancelar convite enviado).
   */
  trailing: 'chevron' | 'selected' | 'unselected' | 'remove';
  onPress?: () => void;
  /** Rótulo do X (trailing remove). */
  removeLabel?: string;
};

/** PartnerRow do Onda (Figma 241:166): avatar, nome, detalhe e o final conforme o uso. */
export function PartnerRow({ name, detail, trailing, onPress, removeLabel }: PartnerRowProps) {
  const { color } = useOnda();
  const check = trailing === 'selected' || trailing === 'unselected';
  const content = (
    <>
      <Avatar name={name} />
      <View style={styles.texts}>
        <Text style={[text.label.large, { color: color.text.primary }]} numberOfLines={1}>
          {name}
        </Text>
        <Text style={[text.body.small, { color: color.text.secondary }]} numberOfLines={1}>
          {detail}
        </Text>
      </View>
      {trailing === 'chevron' ? <ChevronRight color={color.icon.secondary} size={20} /> : null}
      {check ? (
        <View style={[styles.box, { backgroundColor: trailing === 'selected' ? color.bg.brand : color.bg.control }]}>
          {trailing === 'selected' ? <Check color={color.icon.onBrand} size={16} strokeWidth={3} /> : null}
        </View>
      ) : null}
      {trailing === 'remove' ? (
        <IconButton
          icon={<X color={color.icon.secondary} size={24} />}
          accessibilityLabel={removeLabel ?? `Remover ${name}`}
          onPress={onPress}
        />
      ) : null}
    </>
  );

  if (trailing === 'remove') {
    return <View style={[styles.root, styles.withButton, { backgroundColor: color.bg.surface }]}>{content}</View>;
  }
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={check ? 'checkbox' : 'button'}
      accessibilityState={check ? { checked: trailing === 'selected' } : undefined}
      aria-checked={check ? trailing === 'selected' : undefined}
      accessibilityLabel={`${name}, ${detail}`}
      style={({ pressed }) => [styles.root, { backgroundColor: pressed ? color.bg.subtle : color.bg.surface }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    minHeight: 64,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  withButton: {
    paddingRight: space['3xs'],
  },
  texts: {
    flex: 1,
    gap: 2,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
