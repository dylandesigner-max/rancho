import { useFocusEffect } from 'expo-router';
import Users from 'lucide-react-native/icons/users';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, EmptyState, InviteCard, PartnerRow, TopBar } from '@/components/onda';
import { ConvidarParceiroSheet } from '@/components/parceiros/convidar-parceiro-sheet';
import { RemoverParceiroSheet } from '@/components/parceiros/remover-parceiro-sheet';
import { Grupo } from '@/components/perfil/grupo';
import { showNotice } from '@/lib/notice';
import {
  displayName,
  refreshPartners,
  removePartnership,
  respondPartnerInvite,
  usePartners,
  type Partner,
} from '@/lib/partners';
import { space, text, useOnda } from '@/theme/onda';

// V2 · 8 · Parceiros (Perfil → Conta → Parceiros): convites recebidos, parceiros e convites enviados.

export default function Parceiros() {
  const { color } = useOnda();
  const partners = usePartners((s) => s.partners);
  const sent = usePartners((s) => s.sent);
  const received = usePartners((s) => s.received);
  const [inviting, setInviting] = useState(false);
  const [inviteKey, setInviteKey] = useState(0);
  const [removing, setRemoving] = useState<Partner | null>(null);
  const [answering, setAnswering] = useState<{ id: string; accept: boolean } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshPartners();
    }, []),
  );

  const answer = async (id: string, accept: boolean) => {
    setAnswering({ id, accept });
    const result = await respondPartnerInvite(id, accept);
    setAnswering(null);
    if (!result.ok) showNotice('Não deu para responder', result.message);
  };

  const cancel = async (id: string) => {
    const result = await removePartnership(id);
    if (!result.ok) showNotice('Não deu para cancelar', result.message);
  };

  const empty = partners.length === 0 && sent.length === 0 && received.length === 0;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title="Parceiros" />
      {empty ? (
        <View style={styles.empty}>
          <EmptyState
            icon={Users}
            title="Nenhum parceiro ainda"
            description="Convide quem faz as compras com você. Vocês podem dividir a mesma compra, cada um no seu celular."
          />
        </View>
      ) : (
        <ScrollView style={styles.root} contentContainerStyle={styles.content}>
          {received.length > 0 ? (
            <View style={styles.group}>
              <Text style={[text.caption, { color: color.text.secondary }]}>Convites recebidos</Text>
              {received.map((r) => (
                <InviteCard
                  key={r.id}
                  from={displayName(r)}
                  title={`${displayName(r)} quer fazer compras com você`}
                  detail={r.email}
                  busy={answering?.id === r.id ? (answering.accept ? 'accept' : 'decline') : null}
                  onAccept={() => answer(r.id, true)}
                  onDecline={() => answer(r.id, false)}
                />
              ))}
            </View>
          ) : null}
          {partners.length > 0 ? (
            <Grupo title="Seus parceiros">
              {partners.map((p) => (
                <PartnerRow
                  key={p.id}
                  name={displayName(p)}
                  detail={p.email}
                  trailing="chevron"
                  onPress={() => setRemoving(p)}
                />
              ))}
            </Grupo>
          ) : null}
          {sent.length > 0 ? (
            <Grupo title="Convites enviados">
              {sent.map((s) => (
                <PartnerRow
                  key={s.id}
                  name={s.email}
                  detail="Aguardando resposta"
                  trailing="remove"
                  removeLabel={`Cancelar convite para ${s.email}`}
                  onPress={() => cancel(s.id)}
                />
              ))}
            </Grupo>
          ) : null}
        </ScrollView>
      )}
      <View style={styles.footer}>
        <Button
          label="Convidar parceiro"
          onPress={() => {
            setInviteKey((k) => k + 1);
            setInviting(true);
          }}
        />
      </View>
      <ConvidarParceiroSheet key={inviteKey} visible={inviting} onClose={() => setInviting(false)} />
      <RemoverParceiroSheet partner={removing} onClose={() => setRemoving(null)} />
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
    paddingTop: space.md,
    paddingBottom: space.xl,
    gap: space.xl,
  },
  group: {
    gap: space.xs,
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xs,
  },
});
