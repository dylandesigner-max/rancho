import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet, Button, Divider, ListItem } from '@/components/onda';
import { actions, type Purchase } from '@/lib/store';
import { radius, text, useOnda } from '@/theme/onda';

import { NovaCompraSheet } from './nova-compra-sheet';

// Segurar uma compra no Início ou no Histórico (Figma: Prototype → 06 · Início com compras):
// opções, confirmação de exclusão e "Usar como modelo" (folha Nova compra com a lista copiada).

type Step = 'options' | 'delete' | 'template' | null;

const deleteNote = (p: Purchase) => {
  const n = p.items.length;
  const what = n === 0 ? `"${p.name}" sai` : n === 1 ? `"${p.name}" e o item dela saem` : `"${p.name}" e os ${n} itens saem`;
  return `${what} da sua conta, em todos os aparelhos. Não dá para desfazer.`;
};

/** `open(compra)` mostra as opções; `sheets` vai no fim da tela. */
export function usePurchaseOptions() {
  const { color } = useOnda();
  const [target, setTarget] = useState<Purchase | null>(null);
  const [step, setStep] = useState<Step>(null);
  const close = () => setStep(null);

  const sheets = target ? (
    <>
      <BottomSheet visible={step === 'options'} title={target.name} onClose={close}>
        <View style={[styles.card, { backgroundColor: color.bg.canvas }]}>
          <ListItem label="Usar como modelo" onPress={() => setStep('template')} />
          <Divider inset />
          <ListItem label="Excluir compra" tone="danger" onPress={() => setStep('delete')} />
        </View>
      </BottomSheet>
      <BottomSheet
        visible={step === 'delete'}
        title="Excluir compra?"
        onClose={close}
        footer={
          <View>
            <Button
              variant="danger"
              label="Excluir compra"
              onPress={() => {
                close();
                actions.deletePurchase(target.id);
              }}
            />
            <Button variant="ghost" label="Cancelar" onPress={close} />
          </View>
        }>
        <Text style={[text.body.medium, { color: color.text.secondary }]}>{deleteNote(target)}</Text>
      </BottomSheet>
      <NovaCompraSheet
        key={target.id}
        visible={step === 'template'}
        template={target}
        onClose={close}
        onCreate={(name, budgetCents, mode) => {
          close();
          const id = actions.createPurchase(name, budgetCents, mode, target);
          router.push({ pathname: '/compra', params: { id } });
        }}
      />
    </>
  ) : null;

  return {
    open: (purchase: Purchase) => {
      setTarget(purchase);
      setStep('options');
    },
    sheets,
  };
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
});
