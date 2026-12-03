import Check from 'lucide-react-native/icons/check';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

type ItemRowProps = {
  name: string;
  /** Pendente: "12 un. · R$ 5,99 cada" ou "3 un. · sem preço". No carrinho: "12 × R$ 5,99". */
  detail: string;
  /** Valor à direita (estimado ou subtotal). Sem valor, some. */
  amount?: string;
  /** planning = Montagem (sem círculo); pending e inCart = no mercado. */
  status: 'planning' | 'pending' | 'inCart';
  /** Sem onPress, a linha é só leitura (compra finalizada). */
  onPress?: () => void;
  /** Toque no círculo de um pendente: atalho para o carrinho. */
  onCheck?: () => void;
};

/**
 * ItemRow do Onda: linha de item da compra (mín. 64), toda tocável. Pendente: círculo bg/control
 * e valor estimado em text/secondary. No carrinho: check em bg/brand e subtotal em text/accent.
 * Planning (Montagem): sem círculo.
 */
export function ItemRow({ name, detail, amount, status, onPress, onCheck }: ItemRowProps) {
  const { color } = useOnda();
  const inCart = status === 'inCart';
  const circle = (
    <View style={[styles.check, { backgroundColor: inCart ? color.bg.brand : color.bg.control }]}>
      {inCart && <Check color={color.icon.onBrand} size={16} strokeWidth={3} />}
    </View>
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${name}, ${detail}${amount ? `, ${amount}` : ''}${inCart ? ', no carrinho' : ''}`}
      style={({ pressed }) => [
        styles.root,
        {
          backgroundColor: pressed ? color.bg.subtle : color.bg.surface,
        },
      ]}>
      {status === 'planning' ? null : onCheck ? (
        // Área de toque de 44 em volta do círculo de 24.
        <Pressable
          onPress={onCheck}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={`Colocar ${name} no carrinho`}>
          {circle}
        </Pressable>
      ) : (
        circle
      )}
      <View style={styles.texts}>
        <Text style={[text.body.medium, { color: color.text.primary }]}>{name}</Text>
        <Text style={[text.caption, { color: color.text.secondary }]}>{detail}</Text>
      </View>
      {amount ? (
        <Text style={[text.amount.small, { color: inCart ? color.text.accent : color.text.secondary }]}>{amount}</Text>
      ) : null}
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
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: space['3xs'],
  },
});
