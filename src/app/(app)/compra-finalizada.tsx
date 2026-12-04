import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NovaCompraSheet } from '@/components/compra/nova-compra-sheet';
import { PorCategoria } from '@/components/compra/por-categoria';
import { Badge, Button, Divider, Gauge, ItemRow, ListItem, TopBar } from '@/components/onda';
import { checkoutVsApp, closingMessage, controlPercent } from '@/lib/closing';
import { shortDate } from '@/lib/dates';
import { formatBRL, subtotal } from '@/lib/money';
import { actions, cartItems, pendingItems, purchaseById, spentCents, useStore, type Item } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

// V2 · 18 · Fechamento: gauge (orçamento vs. caixa), valores, por categoria (V2 · 6) e a lista. Só leitura.
// Aberta logo depois de concluir (fechamento=1), voltar leva ao Início.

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
  const { id, fechamento } = useLocalSearchParams<{ id?: string; fechamento?: string }>();
  const purchase = useStore(purchaseById(id));
  const [templating, setTemplating] = useState(false);

  if (!purchase) return <Redirect href="/inicio" />;
  // Voltou a ficar em andamento (ex.: mudança em outro aparelho): abre a compra.
  if (purchase.status !== 'done') return <Redirect href={{ pathname: '/compra', params: { id: purchase.id } }} />;

  const bought = cartItems(purchase);
  const left = pendingItems(purchase);
  const app = spentCents(purchase);
  // Compras concluídas antes da etapa 4 não têm o valor do caixa: o fechamento usa a soma do app.
  const checkout = purchase.checkoutCents ?? app;
  const message = closingMessage(purchase.budgetCents, checkout);
  const goBack = () => {
    if (fechamento) router.dismissTo('/inicio');
    else if (router.canGoBack()) router.back();
    else router.replace('/inicio');
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title={purchase.name} onBack={goBack} />
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <View style={styles.status}>
          <Badge status="done" />
          <Text style={[text.body.small, { color: color.text.secondary }]}>
            Concluída em {shortDate(purchase.finishedAt ?? purchase.updatedAt)}
          </Text>
        </View>
        <View style={[styles.control, { backgroundColor: color.bg.surface }]}>
          <Gauge percent={controlPercent(purchase.budgetCents, checkout)} />
          <View style={styles.message}>
            <Text style={[text.heading.small, styles.center, { color: color.text.primary }]}>{message.title}</Text>
            <Text style={[text.body.small, styles.center, { color: color.text.secondary }]}>{message.line}</Text>
          </View>
        </View>
        <View style={styles.values}>
          <View style={[styles.card, { backgroundColor: color.bg.surface }]}>
            {purchase.checkoutCents != null ? (
              <>
                <ListItem label="Caixa" value={formatBRL(purchase.checkoutCents)} />
                <Divider inset />
              </>
            ) : null}
            <ListItem label="Orçamento" value={formatBRL(purchase.budgetCents)} />
            <Divider inset />
            <ListItem label="Somado no app" value={formatBRL(app)} />
          </View>
          <Text style={[text.caption, { color: color.text.secondary }]}>
            {purchase.checkoutCents != null
              ? checkoutVsApp(purchase.checkoutCents, app)
              : // PROVISÓRIO: compra concluída antes do valor do caixa; caso não desenhado no Figma.
                'Concluída antes do valor do caixa: o fechamento usa a soma do app.'}
          </Text>
        </View>
        <PorCategoria purchase={purchase} />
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
  control: {
    borderRadius: radius.lg,
    paddingTop: space.xl,
    paddingBottom: space.lg,
    paddingHorizontal: space.md,
    alignItems: 'center',
    gap: space.xs,
  },
  message: {
    alignSelf: 'stretch',
    gap: space['3xs'],
  },
  center: {
    textAlign: 'center',
  },
  values: {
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
