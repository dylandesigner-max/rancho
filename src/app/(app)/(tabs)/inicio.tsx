import { Redirect, router } from 'expo-router';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CartaoDaCompra } from '@/components/compra/cartao-da-compra';
import { NovaCompraSheet } from '@/components/compra/nova-compra-sheet';
import { usePurchaseOptions } from '@/components/compra/opcoes-da-compra';
import { Button, EmptyState } from '@/components/onda';
import { ConvitesRecebidos } from '@/components/parceiros/convites-recebidos';
import { actions, compareForHome, firstName, useStore } from '@/lib/store';
import { space, text, useOnda } from '@/theme/onda';

// Tela 6 · Início (vazio) e 06 · Início com compras
// (Figma: Prototype → 06 · Início e V2 · 06 · Início com compras). Aba Compras (V2 · 5).

/** Quantas compras o Início mostra; as outras ficam no Histórico. */
const HOME_LIMIT = 3;

export default function Inicio() {
  const { color } = useOnda();
  const userName = useStore((s) => s.userName);
  const purchases = useStore((s) => s.purchases);
  const recent = useMemo(() => [...purchases].sort(compareForHome).slice(0, HOME_LIMIT), [purchases]);
  const [creating, setCreating] = useState(false);
  // Muda a cada abertura da folha: ela volta limpa (nome do mês, sem orçamento).
  const [sheetKey, setSheetKey] = useState(0);
  const options = usePurchaseOptions();
  const name = firstName(userName) || 'você';

  // Sessão encerrada (ex.: saiu em outro lugar): volta para Boas-vindas.
  if (!userName) return <Redirect href="/" />;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <View style={styles.header}>
        <View style={styles.greeting}>
          <Text style={[text.display.medium, { color: color.text.primary }]} accessibilityRole="header">
            Oi, {name}
          </Text>
          <Text style={[text.body.medium, { color: color.text.secondary }]}>Vamos planejar o rancho do mês?</Text>
        </View>
      </View>

      {recent.length > 0 ? (
        <ScrollView style={styles.flex} contentContainerStyle={styles.list}>
          <ConvitesRecebidos />
          <View style={styles.listTitle}>
            <Text style={[text.heading.small, styles.flex, { color: color.text.primary }]} accessibilityRole="header">
              Suas compras
            </Text>
            <Pressable onPress={() => router.navigate('/historico')} accessibilityRole="link" hitSlop={12}>
              <Text style={[text.label.medium, { color: color.text.brand }]}>Ver histórico</Text>
            </Pressable>
          </View>
          {recent.map((p) => (
            <CartaoDaCompra key={p.id} purchase={p} onLongPress={() => options.open(p)} />
          ))}
        </ScrollView>
      ) : (
        <ScrollView style={styles.flex} contentContainerStyle={styles.emptyScroll}>
          <ConvitesRecebidos />
          <View style={styles.empty}>
            <EmptyState
              icon={ShoppingBasket}
              title="Nenhuma compra ainda"
              description="Crie uma compra com o seu orçamento e monte a lista antes de sair de casa."
            />
          </View>
        </ScrollView>
      )}

      <View style={styles.footer}>
        <Button
          label="Nova compra"
          onPress={() => {
            setSheetKey((k) => k + 1);
            setCreating(true);
          }}
        />
      </View>

      <NovaCompraSheet
        key={sheetKey}
        visible={creating}
        onClose={() => setCreating(false)}
        onCreate={(purchaseName, budgetCents, mode) => {
          const id = actions.createPurchase(purchaseName, budgetCents, mode);
          setCreating(false);
          router.push({ pathname: '/compra', params: { id } });
        }}
      />
      {options.sheets}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
  },
  greeting: {
    flex: 1,
    gap: space['3xs'],
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
  },
  emptyScroll: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    paddingTop: space['2xl'],
    gap: space.sm,
  },
  list: {
    paddingHorizontal: space.xl,
    paddingTop: space['2xl'],
    paddingBottom: space.md,
    gap: space.sm,
  },
  listTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xs,
    gap: space.xs,
  },
});
