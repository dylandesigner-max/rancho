import { useFocusEffect } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import BellOff from 'lucide-react-native/icons/bell-off';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Logo, TopBar } from '@/components/onda';
import { disablePush, enablePush, refreshPushStatus, usePushStatus, type PushStatus } from '@/lib/push';
import { openInstallInvite } from '@/lib/pwa';
import { primitives, radius, space, text, useOnda } from '@/theme/onda';

// V2 · 7 · Lembretes (Perfil → Preferências → Lembretes): situação deste aparelho.

const COPY: Record<Exclude<PushStatus, 'unsupported'>, { title: string; description: string }> = {
  on: {
    title: 'Ativados neste aparelho',
    description: 'Avisamos antes de cada compra agendada, nos horários escolhidos em Lembrar.',
  },
  off: {
    title: 'Desativados',
    description: 'Sem avisos no celular. As compras agendadas continuam na Agenda.',
  },
  blocked: {
    title: 'Bloqueados nos ajustes',
    description:
      'Você não permitiu as notificações. Para receber, abra Ajustes › Notificações › Rancho e ative Permitir Notificações.',
  },
  install: {
    title: 'Instale o app para receber',
    description: 'No iPhone, os avisos só chegam com o Rancho na Tela de Início.',
  },
};

/** Exemplo do aviso (como chega no celular). */
function Exemplo() {
  const { color } = useOnda();
  return (
    <View style={styles.group}>
      <Text style={[text.label.medium, { color: color.text.secondary }]} accessibilityRole="header">
        Como chega o aviso
      </Text>
      <View
        style={[styles.notification, { backgroundColor: color.bg.surface }]}
        accessible
        accessibilityLabel="Exemplo: Rancho de dezembro é amanhã. Sábado, 9h, orçamento de R$ 900,00. Toque para revisar a lista.">
        {/* Cor fixa do ícone do app (verde da marca), como no convite de instalação. */}
        <View style={[styles.appIcon, { backgroundColor: primitives.green['400'] }]}>
          <Logo variant="mark" width={26} inverted />
        </View>
        <View style={styles.notificationText}>
          <View style={styles.appRow}>
            <Text style={[text.label.small, { color: color.text.secondary }]}>Rancho</Text>
            <Text style={[text.caption, { color: color.text.secondary }]}>agora</Text>
          </View>
          <Text style={[text.label.medium, { color: color.text.primary }]}>Rancho de dezembro é amanhã</Text>
          <Text style={[text.body.small, { color: color.text.primary }]}>
            Sábado, 9h · orçamento de R$ 900,00. Toque para revisar a lista.
          </Text>
        </View>
      </View>
      <Text style={[text.caption, { color: color.text.secondary }]}>
        Os horários de cada compra são escolhidos ao agendar, em Lembrar.
      </Text>
    </View>
  );
}

export default function Lembretes() {
  const { color } = useOnda();
  const status = usePushStatus();
  const [busy, setBusy] = useState(false);

  // Voltou dos Ajustes ou instalou o app: confere de novo.
  useFocusEffect(
    useCallback(() => {
      void refreshPushStatus();
    }, []),
  );

  const run = (task: () => Promise<unknown>) => async () => {
    setBusy(true);
    await task().catch(() => {});
    setBusy(false);
  };

  const shown = status === null || status === 'unsupported' ? null : status;
  const on = shown === 'on';

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title="Lembretes" />
      <ScrollView style={styles.root} contentContainerStyle={styles.content}>
        {shown ? (
          <View style={[styles.status, { backgroundColor: color.bg.surface }]} accessibilityLiveRegion="polite">
            <View style={[styles.icon, { backgroundColor: on ? color.bg.brandSubtle : color.bg.subtle }]}>
              {on ? <Bell color={color.icon.brand} size={24} /> : <BellOff color={color.icon.secondary} size={24} />}
            </View>
            <View style={styles.texts}>
              <Text style={[text.heading.small, { color: color.text.primary }]}>{COPY[shown].title}</Text>
              <Text style={[text.body.small, { color: color.text.secondary }]}>{COPY[shown].description}</Text>
            </View>
          </View>
        ) : status === 'unsupported' ? (
          // PROVISÓRIO: navegador sem push (raro); caso não desenhado no Figma.
          <Text style={[text.body.small, { color: color.text.secondary }]}>
            Este navegador não recebe lembretes. Instale o Rancho pelo Safari (iPhone) ou pelo Chrome (Android).
          </Text>
        ) : null}
        {shown === 'on' || shown === 'off' ? <Exemplo /> : null}
      </ScrollView>
      {shown === 'on' ? (
        <View style={styles.footer}>
          <Button variant="ghost" label="Desativar lembretes" loading={busy} onPress={run(disablePush)} />
        </View>
      ) : shown === 'off' ? (
        <View style={styles.footer}>
          <Button label="Ativar lembretes" loading={busy} onPress={run(enablePush)} />
        </View>
      ) : shown === 'install' ? (
        <View style={styles.footer}>
          <Button label="Como instalar" onPress={openInstallInvite} />
        </View>
      ) : null}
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
    paddingBottom: space.xl,
    gap: space.lg,
  },
  status: {
    flexDirection: 'row',
    padding: space.lg,
    gap: space.md,
    borderRadius: radius.lg,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: space['2xs'],
  },
  group: {
    gap: space.sm,
  },
  notification: {
    flexDirection: 'row',
    padding: space.sm,
    gap: space.sm,
    borderRadius: radius.lg,
  },
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationText: {
    flex: 1,
    gap: space['3xs'],
  },
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xs,
  },
});
