import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet, Button, Divider, ListItem } from '@/components/onda';
import { CompartilharCompraSheet } from '@/components/parceiros/compartilhar-compra-sheet';
import { showNotice } from '@/lib/notice';
import { leavePurchase } from '@/lib/partners';
import { actions, getState, isSharedWithMe, type Purchase } from '@/lib/store';
import { radius, text, useOnda } from '@/theme/onda';

import { NovaCompraSheet } from './nova-compra-sheet';

// Segurar uma compra no Início ou no Histórico (Figma: Prototype → 06 · Início com compras):
// opções, confirmação de exclusão e "Usar como modelo" (folha Nova compra com a lista copiada).
// Etapa 8 (V2 · 8 · Parceiros): quem criou uma compra não concluída pode compartilhar; quem
// está numa compra de outra pessoa não exclui, só sai dela.

type Step = 'options' | 'delete' | 'leave' | 'share' | 'template' | null;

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
  const [leaving, setLeaving] = useState(false);
  const [shareKey, setShareKey] = useState(0);
  const shared = target ? isSharedWithMe(target, getState().ownerId) : false;

  const sheets = target ? (
    <>
      <BottomSheet visible={step === 'options'} title={target.name} onClose={close}>
        <View style={[styles.card, { backgroundColor: color.bg.canvas }]}>
          {!shared && target.status !== 'done' ? (
            <>
              <ListItem
                label="Compartilhar com parceiros"
                onPress={() => {
                  // Folha nova a cada abertura: começa com quem está na compra agora.
                  setShareKey((k) => k + 1);
                  setStep('share');
                }}
              />
              <Divider inset />
            </>
          ) : null}
          <ListItem label="Usar como modelo" onPress={() => setStep('template')} />
          <Divider inset />
          {shared ? (
            <ListItem label="Sair da compra" tone="danger" onPress={() => setStep('leave')} />
          ) : (
            <ListItem label="Excluir compra" tone="danger" onPress={() => setStep('delete')} />
          )}
        </View>
      </BottomSheet>
      {/* PROVISÓRIO: confirmação de "Sair da compra" (não desenhada no Figma; segue a de excluir). */}
      <BottomSheet
        visible={step === 'leave'}
        title="Sair da compra?"
        onClose={close}
        footer={
          <View>
            <Button
              variant="danger"
              label="Sair da compra"
              loading={leaving}
              onPress={async () => {
                setLeaving(true);
                const result = await leavePurchase(target.id);
                setLeaving(false);
                close();
                if (!result.ok) showNotice('Não deu para sair', result.message);
              }}
            />
            <Button variant="ghost" label="Cancelar" onPress={close} />
          </View>
        }>
        <Text style={[text.body.medium, { color: color.text.secondary }]}>
          {`"${target.name}" sai da sua lista. A compra continua com quem a criou.`}
        </Text>
      </BottomSheet>
      <CompartilharCompraSheet key={`${target.id}-${shareKey}`} purchase={target} visible={step === 'share'} onClose={close} />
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
