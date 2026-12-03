import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountField, BottomSheet, Button, Divider, RadioItem, TextField } from '@/components/onda';
import { suggestedPurchaseName } from '@/lib/dates';
import { getState, type BuyingMode, type Purchase } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

// Tela 7 · Nova compra (Figma: Prototype → 07 · Nova compra) e "Usar como modelo"
// (06 · Início com compras): com modelo, vem o orçamento dele e a lista é copiada.
// V2 · 07: escolhe como comprar (montar a lista antes ou listar enquanto compra).

type NovaCompraSheetProps = {
  visible: boolean;
  /** Compra de origem ("Usar como modelo"). O estado inicial vem dela: troque a `key` ao trocar o modelo. */
  template?: Purchase | null;
  onClose: () => void;
  onCreate: (name: string, budgetCents: number, mode: BuyingMode) => void;
};

const templateNote = (t: Purchase) => {
  const n = t.items.length;
  if (n === 0) return `Com o orçamento de "${t.name}". A lista dela está vazia.`;
  if (n === 1) return `Com o item de "${t.name}", em Pendentes e sem preço.`;
  return `Com os ${n} itens de "${t.name}", todos em Pendentes e sem preço.`;
};

export function NovaCompraSheet({ visible, template, onClose, onCreate }: NovaCompraSheetProps) {
  const { color } = useOnda();
  const [name, setName] = useState(suggestedPurchaseName);
  const [budgetCents, setBudgetCents] = useState(template?.budgetCents ?? 0);
  // Começa com a última escolha feita neste aparelho.
  const [mode, setMode] = useState<BuyingMode>(() => getState().buyingMode);
  // Orçamento é obrigatório: é o centro do controle de gastos.
  const canCreate = name.trim().length > 0 && budgetCents > 0;

  return (
    <BottomSheet
      visible={visible}
      title="Nova compra"
      onClose={onClose}
      footer={
        <Button label="Criar compra" disabled={!canCreate} onPress={() => onCreate(name.trim(), budgetCents, mode)} />
      }>
      {template ? (
        <Text style={[text.body.small, { color: color.text.secondary }]}>{templateNote(template)}</Text>
      ) : null}
      <TextField label="Nome da compra" value={name} onChangeText={setName} autoCapitalize="sentences" returnKeyType="next" />
      <AmountField
        label="Orçamento"
        valueCents={budgetCents}
        onChangeCents={setBudgetCents}
        helper="Quanto você pretende gastar. Dá para mudar depois."
      />
      <View style={styles.group} accessibilityRole="radiogroup">
        <Text style={[text.label.medium, { color: color.text.primary }]}>Como você quer comprar?</Text>
        <View style={[styles.card, { backgroundColor: color.bg.canvas }]}>
          <RadioItem
            surface="canvas"
            label="Montar a lista antes"
            description="Em casa, com categorias e sugestões. Depois é só começar a compra."
            selected={mode === 'plan'}
            onPress={() => setMode('plan')}
          />
          <Divider inset />
          <RadioItem
            surface="canvas"
            label="Listar enquanto compro"
            description="Vai direto para o mercado e adiciona os itens na hora."
            selected={mode === 'shop'}
            onPress={() => setMode('shop')}
          />
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  group: {
    gap: space.xs,
  },
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
});
