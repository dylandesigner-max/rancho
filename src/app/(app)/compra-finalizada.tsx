import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NovaCompraSheet } from '@/components/compra/nova-compra-sheet';
import { Badge, BudgetSummary, Button, Divider, ItemRow, TopBar } from '@/components/onda';
import { shortDate } from '@/lib/dates';
import { formatBRL, subtotal } from '@/lib/money';
import { actions, cartItems, pendingItems, purchaseById, spentCents, useStore, type Item } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

// Tela 18 · Compra finalizada (Figma: Prototype → V2 · 18 · Compra finalizada). Só leitura.

const itemsCount = (n: number) => (n === 1 ? '1 item' : `${n} itens`);
const detail = (i: Item) =>
  `${i.quantity} un.${i.unitPriceCents != null ? ` · ${formatBRL(i.unitPriceCents)} cada` : ''}`;

function Lista({ title, items }: { title: string; items: Item[] }) {
  const { color } = useOnda();
  return (
    <View style={styles.group}>
      <Text style={[text.label.medium, { color: color.text.secondary }]} accessibilityRole="header">
        {title} · {itemsCount(items.length)}
      </Text>
      <View style={[styles.card, { backgroundColor: color.bg.surface }]}>
        {items.map((item, index) => (
          <Fragment key={item.id}>
            {index > 0 && <Divider inset />}
            <ItemRow
              name={item.name}
              status={item.inCart ? 'inCart' : 'pending'}
              detail={detail(item)}
              amount={
                item.inCart && item.unitPriceCents != null
                  ? formatBRL(subtotal(item.quantity, item.unitPriceCents))
                  : undefined
              }
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

export default function CompraFinalizada() {
  const { color } = useOnda();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const purchase = useStore(purchaseById(id));
  const [templating, setTemplating] = useState(false);

  if (!purchase) return <Redirect href="/inicio" />;
  // Voltou a ficar em andamento (ex.: mudança em outro aparelho): abre a compra.
  if (purchase.status !== 'done') return <Redirect href={{ pathname: '/compra', params: { id: purchase.id } }} />;

  const bought = cartItems(purchase);
  const left = pendingItems(purchase);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title={purchase.name} onBack={() => (router.canGoBack() ? router.back() : router.replace('/inicio'))} />
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <View style={styles.status}>
          <Badge status="done" />
          <Text style={[text.body.small, { color: color.text.secondary }]}>
            Concluída em {shortDate(purchase.finishedAt ?? purchase.updatedAt)}
          </Text>
        </View>
        <BudgetSummary budgetCents={purchase.budgetCents} spentCents={spentCents(purchase)} />
        {bought.length > 0 ? <Lista title="Comprados" items={bought} /> : null}
        {left.length > 0 ? <Lista title="Ficaram de fora" items={left} /> : null}
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Usar como modelo" onPress={() => setTemplating(true)} />
      </View>

      <NovaCompraSheet
        visible={templating}
        template={purchase}
        onClose={() => setTemplating(false)}
        onCreate={(name, budgetCents, mode) => {
          setTemplating(false);
          const newId = actions.createPurchase(name, budgetCents, mode, purchase);
          router.push({ pathname: '/compra', params: { id: newId } });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.md,
    gap: space.lg,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  group: {
    gap: space.sm,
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
