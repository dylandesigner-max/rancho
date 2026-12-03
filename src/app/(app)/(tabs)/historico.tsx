import ClipboardList from 'lucide-react-native/icons/clipboard-list';
import { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CartaoDaCompra } from '@/components/compra/cartao-da-compra';
import { usePurchaseOptions } from '@/components/compra/opcoes-da-compra';
import { CabecalhoDaAba } from '@/components/navegacao/cabecalho-da-aba';
import { EmptyState } from '@/components/onda';
import { monthKey, monthTitle } from '@/lib/dates';
import { compareForHome, useStore, type Purchase } from '@/lib/store';
import { space, text, useOnda } from '@/theme/onda';

// Tela 17 · Histórico (Figma: Prototype → V2 · 17 · Histórico). Aba Histórico (V2 · 5).
// Todas as compras, por mês (da criação; nas agendadas, da agenda), do mais recente para o mais antigo.

const monthOf = (p: Purchase) => (p.status === 'scheduled' && p.scheduledAt != null ? p.scheduledAt : p.createdAt);

export default function Historico() {
  const { color } = useOnda();
  const purchases = useStore((s) => s.purchases);
  const options = usePurchaseOptions();

  const groups = useMemo(() => {
    const byMonth = new Map<number, Purchase[]>();
    for (const p of purchases) {
      const key = monthKey(monthOf(p));
      byMonth.set(key, [...(byMonth.get(key) ?? []), p]);
    }
    return [...byMonth.entries()]
      .sort(([a], [b]) => b - a)
      .map(([, list]) => ({ title: monthTitle(monthOf(list[0])), list: list.sort(compareForHome) }));
  }, [purchases]);

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <CabecalhoDaAba title="Histórico" />
      {groups.length === 0 ? (
        // PROVISÓRIO: o Histórico vazio não foi desenhado (o link só aparece com alguma compra).
        <View style={styles.empty}>
          <EmptyState icon={ClipboardList} title="Nenhuma compra ainda" description="As suas compras aparecem aqui." />
        </View>
      ) : (
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          {groups.map((g) => (
            <View key={g.title} style={styles.group}>
              <Text style={[text.label.medium, { color: color.text.secondary }]} accessibilityRole="header">
                {g.title}
              </Text>
              {g.list.map((p) => (
                <CartaoDaCompra key={p.id} purchase={p} onLongPress={() => options.open(p)} />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
      {options.sheets}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
    paddingBottom: space.xl,
    gap: space.xl,
  },
  group: {
    gap: space.sm,
  },
});
