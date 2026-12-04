import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { InviteCard } from '@/components/onda';
import { scheduleLabel } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import { showNotice } from '@/lib/notice';
import {
  displayName,
  refreshPartners,
  respondPartnerInvite,
  respondPurchaseInvite,
  usePartners,
  type PurchaseInvite,
} from '@/lib/partners';
import { space } from '@/theme/onda';

// V2 · 8 · Parceiros → Início com convite: convites de compra e de parceria no topo da aba Compras.

const inviteDetail = (i: PurchaseInvite) =>
  i.scheduledAt != null
    ? `${scheduleLabel(i.scheduledAt)} · orçamento de ${formatBRL(i.budgetCents)}`
    : `Orçamento de ${formatBRL(i.budgetCents)}`;

export function ConvitesRecebidos() {
  const purchaseInvites = usePartners((s) => s.purchaseInvites);
  const received = usePartners((s) => s.received);
  const [answering, setAnswering] = useState<{ id: string; accept: boolean } | null>(null);

  useFocusEffect(
    useCallback(() => {
      void refreshPartners();
    }, []),
  );

  const run = async (id: string, accept: boolean, task: () => Promise<{ ok: boolean; message?: string }>) => {
    setAnswering({ id, accept });
    const result = await task();
    setAnswering(null);
    if (!result.ok) showNotice('Não deu para responder', result.message ?? '');
  };
  const busy = (id: string) => (answering?.id === id ? (answering.accept ? 'accept' : 'decline') : null);

  if (purchaseInvites.length === 0 && received.length === 0) return null;
  return (
    <View style={styles.root}>
      {purchaseInvites.map((i) => (
        <InviteCard
          key={i.purchaseId}
          from={i.from}
          title={`${i.from} convidou você para ${i.name}`}
          detail={inviteDetail(i)}
          busy={busy(i.purchaseId)}
          onAccept={() => run(i.purchaseId, true, () => respondPurchaseInvite(i.purchaseId, true))}
          onDecline={() => run(i.purchaseId, false, () => respondPurchaseInvite(i.purchaseId, false))}
        />
      ))}
      {received.map((r) => (
        <InviteCard
          key={r.id}
          from={displayName(r)}
          title={`${displayName(r)} quer fazer compras com você`}
          detail={r.email}
          busy={busy(r.id)}
          onAccept={() => run(r.id, true, () => respondPartnerInvite(r.id, true))}
          onDecline={() => run(r.id, false, () => respondPartnerInvite(r.id, false))}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: space.sm,
  },
});
