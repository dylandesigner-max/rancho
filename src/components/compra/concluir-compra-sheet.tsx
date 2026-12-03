import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountField, BottomSheet, Button } from '@/components/onda';
import { formatBRL } from '@/lib/money';
import { pendingItems, spentCents, type Purchase } from '@/lib/store';
import { space, text, useOnda } from '@/theme/onda';

// V2 · 13 · Concluir compra: quanto deu no caixa (começa vazio: o número é o do cupom,
// a soma do app fica como referência) e o que ficou de fora. A folha é montada de novo
// a cada abertura (key no pai), então o campo sempre começa vazio.

type ConcluirCompraSheetProps = {
  visible: boolean;
  purchase: Purchase;
  onClose: () => void;
  onConclude: (checkoutCents: number) => void;
};

export function ConcluirCompraSheet({ visible, purchase, onClose, onConclude }: ConcluirCompraSheetProps) {
  const { color } = useOnda();
  const [checkoutCents, setCheckoutCents] = useState(0);
  const left = pendingItems(purchase);

  return (
    <BottomSheet
      visible={visible}
      title="Concluir compra"
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <Button label="Concluir compra" disabled={checkoutCents <= 0} onPress={() => onConclude(checkoutCents)} />
          <Button variant="ghost" label="Voltar para a compra" onPress={onClose} />
        </View>
      }>
      <AmountField
        label="Quanto deu no caixa?"
        valueCents={checkoutCents}
        onChangeCents={setCheckoutCents}
        helper={`Somado no app: ${formatBRL(spentCents(purchase))}`}
      />
      {left.length > 0 ? (
        <View style={styles.left}>
          <Text style={[text.label.medium, { color: color.text.primary }]}>Ficaram de fora ({left.length})</Text>
          <Text style={[text.body.small, { color: color.text.secondary }]}>{left.map((i) => i.name).join(', ')}</Text>
        </View>
      ) : null}
      <Text style={[text.caption, { color: color.text.tertiary }]}>
        Use o valor do cupom fiscal. Ele é o que conta no fechamento; a compra vai para o histórico.
      </Text>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  left: {
    gap: space['3xs'],
  },
  footer: {
    gap: space.xs,
  },
});
