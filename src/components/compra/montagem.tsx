import { Fragment, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Button, Chip, Divider, ItemRow, TopBar } from '@/components/onda';
import { CATEGORIES, categoryOf, normalize, type CategoryKey } from '@/lib/categories';
import { formatBRL, subtotal } from '@/lib/money';
import { actions, type Item, type Purchase } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

import { AdicionarItemSheet } from './adicionar-item-sheet';
import { SeletorDeCategoria } from './categorias';
import { itemTotal, plannedDetail } from './textos-do-item';

// V2 · 19 · Montagem: a lista antes de sair de casa, por categoria, com sugestões.

const itemsCount = (n: number) => (n === 1 ? '1 item' : `${n} itens`);

/** Itens agrupados nas categorias, na ordem do mercado (cada grupo na ordem em que entrou). */
export function byCategory(items: Item[]) {
  return CATEGORIES.map((c) => ({
    category: c,
    items: items.filter((i) => categoryOf(i.category).key === c.key).sort((a, b) => a.createdAt - b.createdAt),
  })).filter((g) => g.items.length > 0);
}

export function Montagem({ purchase }: { purchase: Purchase }) {
  const { color } = useOnda();
  const [suggestFor, setSuggestFor] = useState<CategoryKey>('hortifruti');
  const [adding, setAdding] = useState(false);
  const [addKey, setAddKey] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  // A folha de edição continua com o último item enquanto fecha.
  const [lastEdited, setLastEdited] = useState<Item | null>(null);

  const items = purchase.items;
  const planned = items.reduce((sum, i) => (i.unitPriceCents != null ? sum + subtotal(i.quantity, i.unitPriceCents) : sum), 0);
  const inList = useMemo(() => new Set(items.map((i) => normalize(i.name))), [items]);
  const suggestions = categoryOf(suggestFor).suggestions.filter((s) => !inList.has(normalize(s)));
  const groups = byCategory(items);
  const editing = items.find((i) => i.id === editingId) ?? null;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title={purchase.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/inicio'))} />
      <View style={styles.summary}>
        <View style={[styles.planned, { backgroundColor: color.bg.surface }]}>
          <View style={styles.flex}>
            <Text style={[text.caption, { color: color.text.secondary }]}>Previsto na lista</Text>
            <Text style={[text.amount.medium, { color: color.text.primary }]}>{formatBRL(planned)}</Text>
          </View>
          <View style={styles.end}>
            <Text style={[text.caption, { color: color.text.secondary }]}>Orçamento</Text>
            <Text style={[text.amount.small, { color: color.text.primary }]}>{formatBRL(purchase.budgetCents)}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.block}>
          <Text style={[text.label.medium, { color: color.text.secondary }]}>Sugestões por categoria</Text>
          <SeletorDeCategoria value={suggestFor} onChange={setSuggestFor} />
          {suggestions.length > 0 ? (
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Chip
                  key={s}
                  label={s}
                  onPress={() =>
                    actions.addItem(purchase.id, { name: s, quantity: 1, unitPriceCents: null, category: suggestFor })
                  }
                />
              ))}
            </View>
          ) : (
            // PROVISÓRIO: estado "todas as sugestões já na lista" não desenhado.
            <Text style={[text.body.small, { color: color.text.secondary }]}>
              Tudo de {categoryOf(suggestFor).label} já está na lista.
            </Text>
          )}
        </View>

        <View style={styles.list}>
          <Text style={[text.heading.small, { color: color.text.primary }]} accessibilityRole="header">
            Sua lista · {itemsCount(items.length)}
          </Text>
          {groups.length === 0 ? (
            // PROVISÓRIO: lista vazia da Montagem não desenhada.
            <Text style={[text.body.small, { color: color.text.secondary }]}>
              Toque numa sugestão ou em Adicionar item para começar.
            </Text>
          ) : (
            groups.map((g) => (
              <View key={g.category.key} style={styles.group}>
                <Text style={[text.label.medium, { color: color.text.secondary }]}>{g.category.label}</Text>
                <View style={[styles.card, { backgroundColor: color.bg.surface }]}>
                  {g.items.map((item, index) => (
                    <Fragment key={item.id}>
                      {index > 0 && <Divider inset />}
                      <ItemRow
                        status="planning"
                        name={item.name}
                        detail={plannedDetail(item)}
                        amount={itemTotal(item)}
                        onPress={() => {
                          setEditingId(item.id);
                          setLastEdited(item);
                        }}
                      />
                    </Fragment>
                  ))}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Começar a compra" disabled={items.length === 0} onPress={() => actions.startShopping(purchase.id)} />
        <Button
          variant="ghost"
          label="Adicionar item"
          onPress={() => {
            setAddKey((k) => k + 1);
            setAdding(true);
          }}
        />
      </View>

      <AdicionarItemSheet
        key={`novo-${addKey}`}
        visible={adding}
        onClose={() => setAdding(false)}
        onSave={(item) => {
          actions.addItem(purchase.id, item);
          setAdding(false);
        }}
      />
      {lastEdited ? (
        <AdicionarItemSheet
          key={lastEdited.id}
          visible={!!editing}
          item={editing ?? lastEdited}
          onClose={() => setEditingId(null)}
          onSave={(change) => {
            if (editing) actions.editItem(editing.id, change);
            setEditingId(null);
          }}
          onRemove={() => {
            if (editing) actions.removeItem(editing.id);
            setEditingId(null);
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  summary: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
  },
  planned: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: space.md,
    borderRadius: radius.lg,
    gap: space.md,
  },
  end: {
    alignItems: 'flex-end',
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.md,
    gap: space.lg,
  },
  block: {
    gap: space.sm,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
  list: {
    gap: space.md,
  },
  group: {
    gap: space.xs,
  },
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xs,
  },
});
