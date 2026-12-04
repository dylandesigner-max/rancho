import type { RealtimeChannel } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { actions, getState, isSharedWithMe, onPurchasesChanged, parseReminders, type Item, type Purchase, type PurchaseStatus, type RecordKey } from './store';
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
  // Compra compartilhada: o dono continua sendo quem criou.
  owner_id: p.ownerId ?? ownerId,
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
  ownerId: r.owner_id,
});

const idsOf = (keys: RecordKey[], prefix: 'p' | 'i') =>
  keys.filter((k) => k.startsWith(`${prefix}:`)).map((k) => k.slice(2));

const FORBIDDEN = '42501';

/** Envia as linhas. Recusa das regras só é tolerada em compra compartilhada comigo (vai para `lost`). */
async function upsertTolerant<T extends object>(
  table: 'purchases' | 'purchase_items',
  rows: T[],
  purchaseOf: (row: T) => string,
  isShared: (purchaseId: string) => boolean,
  lost: Set<string>,
) {
  if (!rows.length) return;
  const db = supabase!;
  const { error } = await db.from(table).upsert(rows);
  if (!error) return;
  if (error.code !== FORBIDDEN) throw error;
  for (const row of rows) {
    const { error: rowError } = await db.from(table).upsert([row]);
    if (!rowError) continue;
    if (rowError.code === FORBIDDEN && isShared(purchaseOf(row))) lost.add(purchaseOf(row));
    else throw rowError;
  }
}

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

  // Compra compartilhada que deixou de ser (o parceiro tirou ou a parceria acabou): as regras
  // do banco recusam; ela sai deste aparelho e o resto sobe normalmente.
  const lost = new Set<string>();
  const isShared = (purchaseId: string) => {
    const p = purchases.find((x) => x.id === purchaseId);
    return !!p && isSharedWithMe(p, ownerId);
  };
  await upsertTolerant('purchases', purchaseRows, (r) => r.id, isShared, lost);
  await upsertTolerant(
    'purchase_items',
    itemRows.filter((r) => !lost.has(r.purchase_id)),
    (r) => r.purchase_id,
    isShared,
    lost,
  );
  for (const id of lost) actions.forgetPurchase(id);
  const db = supabase!;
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

// Avisos de "algo pode ter mudado fora daqui" (tempo real ou voltar ao app): a lista de
// parceiros e convites (partners.ts) se atualiza junto com as compras.
const outsideListeners = new Set<() => void>();
export function onOutsideChange(listener: () => void): () => void {
  outsideListeners.add(listener);
  return () => outsideListeners.delete(listener);
}

let outsideTimer: ReturnType<typeof setTimeout> | null = null;
function outsideChanged() {
  if (outsideTimer) clearTimeout(outsideTimer);
  // Uma mudança costuma vir em vários eventos (compra + itens): junta tudo numa rodada.
  outsideTimer = setTimeout(() => {
    void syncPurchases();
    outsideListeners.forEach((l) => l());
  }, 300);
}

// Tempo real (etapa 8): o Supabase avisa quando uma compra, item, convite ou parceria que
// esta conta pode ver muda em outro aparelho (inclusive no do parceiro, no mercado).
let channel: RealtimeChannel | null = null;
function listenRealtime() {
  if (!supabase || channel) return;
  channel = supabase.channel('rancho-mudancas');
  for (const table of ['purchases', 'purchase_items', 'purchase_members', 'partnerships']) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, outsideChanged);
  }
  channel.subscribe((status) => {
    // Reconectou (ex.: voltou o sinal): pode ter perdido avisos no meio tempo.
    if (status === 'SUBSCRIBED') outsideChanged();
  });
}
function stopRealtime() {
  if (!supabase || !channel) return;
  void supabase.removeChannel(channel);
  channel = null;
}

/**
 * Liga a sincronização automática: logo depois de cada mudança (com uma pequena
 * espera para juntar várias), ao voltar para o app, quando a internet volta e quando
 * algo muda em outro aparelho (tempo real).
 */
export function startPurchaseSync(): void {
  if (!supabase || started) return;
  started = true;
  onPurchasesChanged(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncPurchases(), 1500);
  });
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.addEventListener('online', outsideChanged);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') outsideChanged();
    });
  } else {
    AppState.addEventListener('change', (s) => {
      if (s === 'active') outsideChanged();
    });
  }
  supabase.auth.onAuthStateChange((_event, session) => {
    // Sem chamadas assíncronas ao Supabase aqui dentro (recomendação da biblioteca).
    setTimeout(() => (session ? listenRealtime() : stopRealtime()), 0);
  });
}

/** Antes de sair da conta: tenta subir o que falta (até 4 s). true = nada ficou para trás. */
export async function flushPurchases(): Promise<boolean> {
  if (!supabase) return false;
  await Promise.race([syncPurchases(), new Promise((r) => setTimeout(r, 4000))]);
  const { dirty, deleted } = getState();
  return Object.keys(dirty).length === 0 && deleted.length === 0;
}
