import { AppState, Platform } from 'react-native';

import { actions, getState, onPurchasesChanged, parseReminders, type Item, type Purchase, type PurchaseStatus, type RecordKey } from './store';
import { supabase } from './supabase';

// Compras na nuvem (Supabase fase B, tabelas purchases e purchase_items).
//
// O app sempre mostra e altera o que está no aparelho; nada espera a rede. Cada mudança
// fica marcada (store.dirty / store.deleted) e esta sincronização:
//   1. sobe o que mudou (compras antes dos itens) e apaga o que foi apagado;
//   2. baixa as compras da conta e mistura: o que ainda não subiu vale o do aparelho,
//      o resto vale o do Supabase (mudanças feitas em outro aparelho).
// Sem internet, as marcas ficam e tudo sobe quando o sinal voltar.

type PurchaseRow = {
  id: string;
  owner_id: string;
  name: string;
  budget_cents: number;
  status: PurchaseStatus;
  scheduled_at: string | null;
  checkout_cents: number | null;
  /** Coluna da migração da etapa 5; só vai no envio quando há lembretes (ver purchaseToRow). */
  reminders?: number[] | null;
  finished_at: string | null;
  created_at: string;
  updated_at: string;
};

type ItemRow = {
  id: string;
  purchase_id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit_price_cents: number | null;
  in_cart: boolean;
  cart_at: string | null;
  created_at: string;
  updated_at: string;
};

const iso = (ms: number | null | undefined) => (ms == null ? null : new Date(ms).toISOString());
const ms = (value: string | null) => (value == null ? null : Date.parse(value));

const purchaseToRow = (p: Purchase, ownerId: string): PurchaseRow => ({
  id: p.id,
  owner_id: ownerId,
  name: p.name,
  budget_cents: p.budgetCents,
  status: p.status,
  scheduled_at: iso(p.scheduledAt),
  checkout_cents: p.checkoutCents,
  // Sem lembretes, a coluna fica de fora: a sincronização segue funcionando mesmo antes
  // da migração da etapa 5 ser rodada no Supabase.
  ...(p.reminders.length ? { reminders: p.reminders } : {}),
  finished_at: iso(p.finishedAt),
  created_at: iso(p.createdAt)!,
  updated_at: iso(p.updatedAt)!,
});

const itemToRow = (i: Item, purchaseId: string): ItemRow => ({
  id: i.id,
  purchase_id: purchaseId,
  name: i.name,
  category: i.category,
  quantity: i.quantity,
  unit_price_cents: i.unitPriceCents,
  in_cart: i.inCart,
  cart_at: iso(i.cartAt),
  created_at: iso(i.createdAt)!,
  updated_at: iso(i.updatedAt)!,
});

const rowToItem = (r: ItemRow): Item => ({
  id: r.id,
  name: r.name,
  category: r.category,
  quantity: r.quantity,
  unitPriceCents: r.unit_price_cents,
  inCart: r.in_cart,
  cartAt: ms(r.cart_at) ?? undefined,
  createdAt: ms(r.created_at)!,
  updatedAt: ms(r.updated_at)!,
});

const rowToPurchase = (r: PurchaseRow & { purchase_items: ItemRow[] }): Purchase => ({
  id: r.id,
  name: r.name,
  budgetCents: r.budget_cents,
  status: r.status,
  scheduledAt: ms(r.scheduled_at),
  checkoutCents: r.checkout_cents,
  reminders: parseReminders(r.reminders),
  finishedAt: ms(r.finished_at),
  items: (r.purchase_items ?? []).map(rowToItem),
  createdAt: ms(r.created_at)!,
  updatedAt: ms(r.updated_at)!,
});

const idsOf = (keys: RecordKey[], prefix: 'p' | 'i') =>
  keys.filter((k) => k.startsWith(`${prefix}:`)).map((k) => k.slice(2));

/** Sobe as mudanças marcadas. Erro = para tudo e tenta de novo depois. */
async function push(ownerId: string) {
  const { purchases, dirty, deleted } = getState();
  const sent = { ...dirty };
  const keys = Object.keys(sent) as RecordKey[];
  const sentDeleted = [...deleted];

  const purchaseIds = new Set(idsOf(keys, 'p'));
  const itemIds = new Set(idsOf(keys, 'i'));
  const purchaseRows: PurchaseRow[] = [];
  const itemRows: ItemRow[] = [];
  for (const p of purchases) {
    if (purchaseIds.has(p.id)) purchaseRows.push(purchaseToRow(p, ownerId));
    for (const i of p.items) if (itemIds.has(i.id)) itemRows.push(itemToRow(i, p.id));
  }

  const db = supabase!;
  if (purchaseRows.length) {
    const { error } = await db.from('purchases').upsert(purchaseRows);
    if (error) throw error;
  }
  if (itemRows.length) {
    const { error } = await db.from('purchase_items').upsert(itemRows);
    if (error) throw error;
  }
  const deletedItems = idsOf(sentDeleted, 'i');
  if (deletedItems.length) {
    const { error } = await db.from('purchase_items').delete().in('id', deletedItems);
    if (error) throw error;
  }
  const deletedPurchases = idsOf(sentDeleted, 'p');
  if (deletedPurchases.length) {
    const { error } = await db.from('purchases').delete().in('id', deletedPurchases);
    if (error) throw error;
  }
  actions.pushed(sent, sentDeleted);
}

/** Baixa as compras da conta e mistura com o que ainda não subiu. */
async function pull() {
  const { data, error } = await supabase!
    .from('purchases')
    .select('*, purchase_items(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  const remote = (data as (PurchaseRow & { purchase_items: ItemRow[] })[]).map(rowToPurchase);

  // Lê de novo: algo pode ter mudado no aparelho enquanto a resposta vinha.
  const { purchases: local, dirty, deleted } = getState();
  const isDirty = (key: RecordKey) => dirty[key] !== undefined;
  const isDeleted = (key: RecordKey) => deleted.includes(key);
  const localById = new Map(local.map((p) => [p.id, p]));
  const remoteIds = new Set(remote.map((p) => p.id));

  const merged: Purchase[] = [];
  for (const r of remote) {
    if (isDeleted(`p:${r.id}`)) continue;
    const l = localById.get(r.id);
    const base = l && isDirty(`p:${r.id}`) ? { ...l } : { ...r };
    const localItems = new Map((l?.items ?? []).map((i) => [i.id, i]));
    const remoteItemIds = new Set(r.items.map((i) => i.id));
    const items: Item[] = [];
    for (const ri of r.items) {
      if (isDeleted(`i:${ri.id}`)) continue;
      const li = localItems.get(ri.id);
      items.push(li && isDirty(`i:${ri.id}`) ? li : ri);
    }
    // Itens novos do aparelho que ainda não subiram.
    for (const li of l?.items ?? []) if (!remoteItemIds.has(li.id) && isDirty(`i:${li.id}`)) items.push(li);
    merged.push({ ...base, items });
  }
  // Compras novas do aparelho que ainda não subiram. As demais que não vieram foram apagadas em outro lugar.
  for (const l of local) if (!remoteIds.has(l.id) && isDirty(`p:${l.id}`)) merged.push(l);

  merged.sort((a, b) => b.createdAt - a.createdAt);
  actions.pulled(merged);
}

let running: Promise<void> | null = null;
let again = false;

// Mudou algo no aparelho durante uma sincronização: emenda mais uma rodada no fim.
onPurchasesChanged(() => {
  if (running) again = true;
});

/**
 * Sincroniza agora. Chamadas durante uma sincronização em andamento geram uma
 * rodada extra no fim, para nada ficar para trás. Nunca lança erro.
 */
export function syncPurchases(): Promise<void> {
  if (!supabase) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    do {
      again = false;
      try {
        const { data } = await supabase!.auth.getSession();
        const user = data.session?.user;
        if (!user) return;
        actions.adoptPurchases(user.id);
        await push(user.id);
        await pull();
      } catch {
        // Sem internet ou tabela ainda não criada: as marcas ficam para a próxima.
        return;
      }
    } while (again);
  })().finally(() => {
    running = null;
  });
  return running;
}

let started = false;
let timer: ReturnType<typeof setTimeout> | null = null;

/**
 * Liga a sincronização automática: logo depois de cada mudança (com uma pequena
 * espera para juntar várias), ao voltar para o app e quando a internet volta.
 */
export function startPurchaseSync(): void {
  if (!supabase || started) return;
  started = true;
  onPurchasesChanged(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncPurchases(), 1500);
  });
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('online', () => void syncPurchases());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void syncPurchases();
    });
  } else {
    AppState.addEventListener('change', (s) => {
      if (s === 'active') void syncPurchases();
    });
  }
}

/** Antes de sair da conta: tenta subir o que falta (até 4 s). true = nada ficou para trás. */
export async function flushPurchases(): Promise<boolean> {
  if (!supabase) return false;
  await Promise.race([syncPurchases(), new Promise((r) => setTimeout(r, 4000))]);
  const { dirty, deleted } = getState();
  return Object.keys(dirty).length === 0 && deleted.length === 0;
}
