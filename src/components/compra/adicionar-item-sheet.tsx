import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountField, BottomSheet, Button, QuantityStepper, TextField } from '@/components/onda';
import { CATEGORIES, categoryOf, guessCategory, type CategoryKey } from '@/lib/categories';
import { formatBRL, subtotal } from '@/lib/money';
import type { Item } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

import { SeletorDeCategoria } from './categorias';

// Tela 9 · Adicionar item e Editar item da Montagem (Figma: 09 · Adicionar item e
// V2 · 19 · Montagem). A categoria vem do nome digitado até a pessoa escolher outra.
// O estado inicial vem do item: troque a `key` ao abrir para outro item.

export type ItemData = Pick<Item, 'name' | 'quantity' | 'unitPriceCents'> & { category: CategoryKey };

type AdicionarItemSheetProps = {
  visible: boolean;
  /** Item da lista = Editar item (com "Remover da lista"). */
  item?: Item | null;
  onClose: () => void;
  onSave: (item: ItemData) => void;
  onRemove?: () => void;
};

export function AdicionarItemSheet({ visible, item, onClose, onSave, onRemove }: AdicionarItemSheetProps) {
  const { color } = useOnda();
  const editing = !!item;
  const [name, setName] = useState(item?.name ?? '');
  const [quantity, setQuantity] = useState(item?.quantity ?? 1);
  const [priceCents, setPriceCents] = useState(item?.unitPriceCents ?? 0);
  const [picked, setPicked] = useState<CategoryKey | null>(item ? categoryOf(item.category).key : null);

  const guess = guessCategory(name);
  const category = picked ?? guess ?? 'outros';
  // A categoria sugerida (ou a do item) vem primeiro na fileira; a escolhida na mão não pula.
  const lead = item ? categoryOf(item.category).key : (guess ?? 'outros');
  const order = [CATEGORIES.find((c) => c.key === lead)!, ...CATEGORIES.filter((c) => c.key !== lead)];

  const save = () =>
    onSave({ name: name.trim(), quantity, unitPriceCents: priceCents > 0 ? priceCents : null, category });

  return (
    <BottomSheet
      visible={visible}
      title={editing ? item.name : 'Adicionar item'}
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <Button
            label={editing ? 'Salvar alterações' : 'Adicionar à lista'}
            disabled={name.trim().length === 0}
            onPress={save}
          />
          {editing && onRemove ? <Button variant="danger" label="Remover da lista" onPress={onRemove} /> : null}
        </View>
      }>
      <TextField
        label="Nome do item"
        placeholder="Ex.: Molho de tomate"
        value={name}
        onChangeText={setName}
        autoFocus={!editing}
        autoCapitalize="sentences"
        returnKeyType="next"
      />
      <View style={styles.row}>
        <View style={styles.col}>
          <QuantityStepper value={quantity} onChange={setQuantity} />
        </View>
        <View style={styles.col}>
          <AmountField label="Preço (opcional)" valueCents={priceCents} onChangeCents={setPriceCents} />
        </View>
      </View>
      {priceCents > 0 && (
        <View style={[styles.subtotal, { backgroundColor: color.bg.accentSubtle }]}>
          <View style={styles.calc}>
            <Text style={[text.caption, { color: color.text.secondary }]}>Subtotal</Text>
            <Text style={[text.body.small, { color: color.text.primary }]}>
              {quantity} × {formatBRL(priceCents)}
            </Text>
          </View>
          <Text style={[text.amount.medium, { color: color.text.accent }]}>
            {formatBRL(subtotal(quantity, priceCents))}
          </Text>
        </View>
      )}
      <View style={styles.category}>
        <Text style={[text.label.medium, { color: color.text.primary }]}>Categoria</Text>
        <SeletorDeCategoria value={category} onChange={setPicked} onSheet order={order} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.md,
  },
  col: {
    flex: 1,
  },
  subtotal: {
    borderRadius: radius.md,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calc: {
    gap: space['3xs'],
  },
  category: {
    gap: space.xs,
  },
  footer: {
    gap: space.xs,
  },
});
