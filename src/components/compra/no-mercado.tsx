import { router } from 'expo-router';
import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import ShoppingCart from 'lucide-react-native/icons/shopping-cart';
import ShoppingCartMinus from 'lucide-react-native/icons/shopping-cart-minus';
import Trash from 'lucide-react-native/icons/trash';
import { Fragment, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BudgetSummary, Button, Divider, EmptyState, ItemRow, Tabs, TopBar } from '@/components/onda';
import { actions, cartItems, pendingItems, spentCents, type Item, type Purchase } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

import { AdicionarItemSheet } from './adicionar-item-sheet';
import { ColocarNoCarrinhoSheet } from './colocar-no-carrinho-sheet';
import { ConcluirCompraSheet } from './concluir-compra-sheet';
import { LinhaArrastavel, semArrasto } from './linha-arrastavel';
import { byCategory } from './montagem';
import { cartDetail, itemTotal, plannedDetail } from './textos-do-item';

// V2 · 10 · No mercado (e 08 · Compra, lista vazia): pendentes por categoria, carrinho,
// arrastar para a esquerda para as ações rápidas e "Concluir compra" no fim do carrinho.

type Aba = 'pendentes' | 'carrinho';

const pendingCount = (n: number) => (n === 1 ? '1 item ainda em Pendentes' : `${n} itens ainda em Pendentes`);

export function NoMercado({ purchase }: { purchase: Purchase }) {
  const { color } = useOnda();
  const [adding, setAdding] = useState(false);
  const [addKey, setAddKey] = useState(0);
  const [concluding, setConcluding] = useState(false);
  const [concludeKey, setConcludeKey] = useState(0);
  const [aba, setAba] = useState<Aba>('pendentes');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const spent = spentCents(purchase);
  const pending = pendingItems(purchase);
  const cart = cartItems(purchase);
  const selected = purchase.items.find((i) => i.id === selectedId) ?? null;
  const toCart = (i: Item) => actions.putInCart(i.id, i.quantity, i.unitPriceCents);

  const pendingRow = (item: Item) => (
    <LinhaArrastavel
      actions={[
        { label: 'Carrinho', icon: ShoppingCart, tone: 'brand', onPress: () => toCart(item) },
        { label: 'Remover', icon: Trash, tone: 'danger', onPress: () => actions.removeItem(item.id) },
      ]}>
      <ItemRow
        name={item.name}
        status="pending"
        detail={plannedDetail(item)}
        amount={itemTotal(item)}
        onPress={semArrasto(() => setSelectedId(item.id))}
        onCheck={semArrasto(() => toCart(item))}
      />
    </LinhaArrastavel>
  );

  const cartRow = (item: Item) => (
    <LinhaArrastavel
      actions={[
        { label: 'Remover', icon: ShoppingCartMinus, tone: 'danger', onPress: () => actions.returnToPending(item.id) },
      ]}>
      <ItemRow
        name={item.name}
        status="inCart"
        detail={cartDetail(item)}
        amount={itemTotal(item)}
        onPress={semArrasto(() => setSelectedId(item.id))}
      />
    </LinhaArrastavel>
  );

  const card = (items: Item[], row: (i: Item) => ReactNode) => (
    <View style={[styles.card, { backgroundColor: color.bg.surface }]}>
      {items.map((item, index) => (
        <Fragment key={item.id}>
          {index > 0 && <Divider inset />}
          {row(item)}
        </Fragment>
      ))}
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title={purchase.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/inicio'))} />
      <View style={styles.summary}>
        <BudgetSummary budgetCents={purchase.budgetCents} spentCents={spent} />
      </View>

      {purchase.items.length === 0 ? (
        <View style={styles.empty}>
          <EmptyState
            icon={ClipboardList}
            title="Sua lista está vazia"
            description="Adicione o que precisa comprar. O preço pode ficar para a hora do mercado."
          />
        </View>
      ) : (
        <>
          <View style={styles.tabs}>
            <Tabs
              value={aba}
              onChange={setAba}
              tabs={[
                { key: 'pendentes', label: 'Pendentes', count: pending.length },
                { key: 'carrinho', label: 'No carrinho', count: cart.length },
              ]}
            />
          </View>
          <ScrollView style={styles.flex} contentContainerStyle={styles.listContent}>
            {aba === 'pendentes' ? (
              pending.length > 0 ? (
                byCategory(pending).map((g) => (
                  <View key={g.category.key} style={styles.group}>
                    <Text style={[text.label.medium, { color: color.text.secondary }]}>{g.category.label}</Text>
                    {card(g.items, pendingRow)}
                  </View>
                ))
              ) : (
                // PROVISÓRIO: estado vazio de cada aba ainda não foi desenhado no Figma.
                <Text style={[text.body.medium, styles.tabEmpty, { color: color.text.secondary }]}>Tudo no carrinho!</Text>
              )
            ) : cart.length > 0 ? (
              <>
                {card(cart, cartRow)}
                <View style={styles.conclude}>
                  <Button
                    label="Concluir compra"
                    onPress={() => {
                      setConcludeKey((k) => k + 1);
                      setConcluding(true);
                    }}
                  />
                  {pending.length > 0 ? (
                    <Text style={[text.caption, styles.center, { color: color.text.secondary }]}>
                      {pendingCount(pending.length)}
                    </Text>
                  ) : null}
                </View>
              </>
            ) : (
              // PROVISÓRIO: estado vazio de cada aba ainda não foi desenhado no Figma.
              <Text style={[text.body.medium, styles.tabEmpty, { color: color.text.secondary }]}>
                Nada no carrinho ainda. Toque no círculo de um item pendente para colocar.
              </Text>
            )}
          </ScrollView>
        </>
      )}

      <View style={styles.footer}>
        <Button
          variant={purchase.items.length === 0 ? 'primary' : 'ghost'}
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
          setAba('pendentes');
        }}
      />
      <ColocarNoCarrinhoSheet
        item={selected}
        budgetCents={purchase.budgetCents}
        spentCents={spent}
        onClose={() => setSelectedId(null)}
        onConfirm={(quantity, unitPriceCents) => {
          if (!selected) return;
          if (selected.inCart) actions.updateCartItem(selected.id, quantity, unitPriceCents);
          else actions.putInCart(selected.id, quantity, unitPriceCents);
          setSelectedId(null);
        }}
        onReturnToPending={() => {
          if (selected) actions.returnToPending(selected.id);
          setSelectedId(null);
        }}
        onRemove={() => {
          if (selected) actions.removeItem(selected.id);
          setSelectedId(null);
        }}
      />
      <ConcluirCompraSheet
        key={`concluir-${concludeKey}`}
        visible={concluding}
        purchase={purchase}
        onClose={() => setConcluding(false)}
        onConclude={(checkoutCents) => {
          setConcluding(false);
          actions.concludePurchase(purchase.id, checkoutCents);
          // Fechamento (V2 · 18); dali, voltar leva ao Início.
          router.replace({ pathname: '/compra-finalizada', params: { id: purchase.id, fechamento: '1' } });
        }}
      />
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
  tabs: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  listContent: {
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    gap: space.md,
  },
  group: {
    gap: space.xs,
  },
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  conclude: {
    gap: space.xs,
  },
  center: {
    textAlign: 'center',
  },
  tabEmpty: {
    textAlign: 'center',
    paddingVertical: space['2xl'],
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xs,
  },
});
