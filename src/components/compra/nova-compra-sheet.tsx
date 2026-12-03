import { useState } from 'react';
import { Text } from 'react-native';

import { AmountField, BottomSheet, Button, TextField } from '@/components/onda';
import { suggestedPurchaseName } from '@/lib/dates';
import type { Purchase } from '@/lib/store';
import { text, useOnda } from '@/theme/onda';

// Tela 7 · Nova compra (Figma: Prototype → 07 · Nova compra) e "Usar como modelo"
// (06 · Início com compras): com modelo, vem o orçamento dele e a lista é copiada.

type NovaCompraSheetProps = {
  visible: boolean;
  /** Compra de origem ("Usar como modelo"). O estado inicial vem dela: troque a `key` ao trocar o modelo. */
  template?: Purchase | null;
  onClose: () => void;
  onCreate: (name: string, budgetCents: number) => void;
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
  // Orçamento é obrigatório: é o centro do controle de gastos.
  const canCreate = name.trim().length > 0 && budgetCents > 0;

  return (
    <BottomSheet
      visible={visible}
      title="Nova compra"
      onClose={onClose}
      footer={
        <Button label="Criar compra" disabled={!canCreate} onPress={() => onCreate(name.trim(), budgetCents)} />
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
    </BottomSheet>
  );
}
