import { router } from 'expo-router';

import { budgetState, PurchaseCard, type BadgeStatus } from '@/components/onda';
import { scheduleLabel, shortDate } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import { sharedWithLabel, usePartners } from '@/lib/partners';
import { cartItems, isInProgress, spentCents, useStore, type Purchase } from '@/lib/store';

// Uma compra na lista do Início ou do Histórico (Figma: PurchaseCard).

const itemsCount = (n: number) => (n === 1 ? '1 item' : `${n} itens`);

export function badgeStatus(p: Purchase): BadgeStatus {
  if (p.status === 'done') return 'done';
  if (p.status === 'scheduled') return 'scheduled';
  return 'inProgress';
}

function detail(p: Purchase): string {
  const spent = `${formatBRL(spentCents(p))} de ${formatBRL(p.budgetCents)}`;
  if (p.status === 'done') return `${shortDate(p.finishedAt ?? p.updatedAt)} · ${spent}`;
  if (p.status === 'scheduled') {
    return p.scheduledAt != null ? `${scheduleLabel(p.scheduledAt)} · ${itemsCount(p.items.length)}` : itemsCount(p.items.length);
  }
  if (p.items.length === 0) return `Lista vazia · orçamento de ${formatBRL(p.budgetCents)}`;
  return `${cartItems(p).length} de ${itemsCount(p.items.length)} · ${spent}`;
}

/** Abre a compra: finalizada vai para o resumo (tela 18); as outras, para a compra (tela 10). */
export function openPurchase(p: Purchase) {
  if (p.status === 'done') router.push({ pathname: '/compra-finalizada', params: { id: p.id } });
  else router.push({ pathname: '/compra', params: { id: p.id } });
}

export function CartaoDaCompra({ purchase, onLongPress }: { purchase: Purchase; onLongPress: () => void }) {
  const spent = spentCents(purchase);
  const state = budgetState(purchase.budgetCents, spent);
  const accountId = useStore((s) => s.ownerId);
  const people = usePartners((s) => s.people[purchase.id]);
  // Compra compartilhada (V2 · 8): "Com Ana Souza · …".
  const shared = sharedWithLabel(people, accountId);
  return (
    <PurchaseCard
      name={purchase.name}
      status={badgeStatus(purchase)}
      detail={shared ? `${shared} · ${detail(purchase)}` : detail(purchase)}
      progress={
        isInProgress(purchase)
          ? {
              value: purchase.budgetCents > 0 ? spent / purchase.budgetCents : 0,
              tone: state === 'normal' ? 'accent' : state === 'warning' ? 'warning' : 'danger',
            }
          : undefined
      }
      onPress={() => openPurchase(purchase)}
      onLongPress={onLongPress}
    />
  );
}
