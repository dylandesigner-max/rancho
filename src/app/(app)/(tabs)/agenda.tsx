import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AgendarCompraSheet } from '@/components/agenda/agendar-compra-sheet';
import { Calendario } from '@/components/agenda/calendario';
import { CartaoDaCompra } from '@/components/compra/cartao-da-compra';
import { usePurchaseOptions } from '@/components/compra/opcoes-da-compra';
import { AtivarLembretesSheet } from '@/components/lembretes/ativar-lembretes-sheet';
import { CabecalhoDaAba } from '@/components/navegacao/cabecalho-da-aba';
import { Button } from '@/components/onda';
import { dayKey, longDayLabel, startOfDay } from '@/lib/calendar';
import { enablePush, markPushAsked, pushOffer } from '@/lib/push';
import { openInstallInvite } from '@/lib/pwa';
import { actions, useStore } from '@/lib/store';
import { space, text, useOnda } from '@/theme/onda';

// Aba Agenda (Figma: V2 · 5 · Navegação → Agenda). Calendário do mês: tocar num dia com compra
// mostra as compras dele; tocar num dia sem compra (de hoje em diante) abre "Agendar compra".

export default function Agenda() {
  const { color } = useOnda();
  const purchases = useStore((s) => s.purchases);
  const now = new Date();
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selected, setSelected] = useState<number | null>(null);
  const [scheduling, setScheduling] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  const [offer, setOffer] = useState<'off' | 'install' | null>(null);
  const options = usePurchaseOptions();

  const byDay = useMemo(() => {
    const map = new Map<number, typeof purchases>();
    for (const p of purchases) {
      if (p.scheduledAt == null) continue;
      const key = dayKey(p.scheduledAt);
      map.set(key, [...(map.get(key) ?? []), p]);
    }
    for (const list of map.values()) list.sort((a, b) => a.scheduledAt! - b.scheduledAt!);
    return map;
  }, [purchases]);
  const marked = useMemo(() => new Set(byDay.keys()), [byDay]);

  const selectedKey = selected == null ? null : dayKey(selected);
  const dayPurchases = selectedKey == null ? [] : (byDay.get(selectedKey) ?? []);
  const canSchedule = (day: number) => day >= startOfDay(Date.now());

  const openSheet = (day: number) => {
    setSelected(day);
    setSheetKey((k) => k + 1);
    setScheduling(true);
  };

  const onDayPress = (ms: number) => {
    const day = startOfDay(ms);
    const d = new Date(day);
    // Dia de outro mês: o calendário passa para ele.
    if (d.getMonth() !== view.month) setView({ year: d.getFullYear(), month: d.getMonth() });
    if (!byDay.has(dayKey(day)) && canSchedule(day)) openSheet(day);
    else setSelected(day);
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <CabecalhoDaAba title="Agenda" />
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        <Calendario
          year={view.year}
          month={view.month}
          selected={selectedKey}
          marked={marked}
          onMonthChange={(year, month) => setView({ year, month })}
          onDayPress={onDayPress}
        />
        {selected != null ? (
          <View style={styles.day}>
            <Text style={[text.label.medium, { color: color.text.secondary }]} accessibilityRole="header">
              {longDayLabel(selected)}
            </Text>
            {dayPurchases.length > 0 ? (
              dayPurchases.map((p) => <CartaoDaCompra key={p.id} purchase={p} onLongPress={() => options.open(p)} />)
            ) : (
              <Text style={[text.body.small, { color: color.text.secondary }]}>Nada agendado neste dia.</Text>
            )}
            {canSchedule(selected) && dayPurchases.length > 0 ? (
              <Button variant="ghost" label="Agendar outra compra neste dia" onPress={() => openSheet(selected)} />
            ) : null}
          </View>
        ) : (
          // PROVISÓRIO: dica antes de tocar num dia (não desenhada no Figma).
          <Text style={[text.body.small, { color: color.text.secondary }]}>
            Toque num dia para agendar uma compra.
          </Text>
        )}
      </ScrollView>

      {selected != null ? (
        <AgendarCompraSheet
          key={sheetKey}
          visible={scheduling}
          day={selected}
          onClose={() => setScheduling(false)}
          onSchedule={(name, budgetCents, scheduledAt, reminders) => {
            actions.schedulePurchase(name, budgetCents, scheduledAt, reminders);
            setScheduling(false);
            // Primeira compra com lembrete: pergunta se quer receber os avisos (uma vez por aparelho).
            // Espera a folha de agendar fechar antes de abrir a outra.
            if (reminders.length > 0) {
              void pushOffer().then((kind) => {
                if (kind) setTimeout(() => setOffer(kind), 300);
              });
            }
          }}
        />
      ) : null}
      <AtivarLembretesSheet
        visible={offer != null}
        kind={offer ?? 'off'}
        onClose={() => {
          markPushAsked();
          setOffer(null);
        }}
        onActivate={() => {
          markPushAsked();
          setOffer(null);
          void enablePush();
        }}
        onInstall={() => {
          markPushAsked();
          setOffer(null);
          setTimeout(openInstallInvite, 300);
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
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
    paddingBottom: space.xl,
    gap: space.md,
  },
  day: {
    gap: space.xs,
  },
});
