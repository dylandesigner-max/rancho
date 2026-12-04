import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { isUuid, newId } from './id';
import { subtotal } from './money';

// Estado do app guardado no aparelho (AsyncStorage; no navegador/PWA vira
// localStorage). As compras moram aqui primeiro, para funcionar offline no mercado,
// e sobem para a conta no Supabase pela sincronização (src/lib/sync.ts).

export type Item = {
  id: string;
  name: string;
  /** Categoria fixa do app (etapa 3 da V2); null = sem categoria. */
  category: string | null;
  quantity: number;
  /** Preço unitário em centavos; null = ainda sem preço (planejamento). */
  unitPriceCents: number | null;
  inCart: boolean;
  /** Quando foi para o carrinho (ms). O último colocado aparece no topo. */
  cartAt?: number;
  /** Quando entrou na lista (ms). Pendentes seguem esta ordem. */
  createdAt: number;
  updatedAt: number;
};

/** Situação da compra: agendada, em montagem, comprando ou finalizada. */
export type PurchaseStatus = 'scheduled' | 'planning' | 'shopping' | 'done';

export type Purchase = {
  id: string;
  name: string;
  budgetCents: number;
  status: PurchaseStatus;
  /** Data e hora agendadas (ms), para a etapa 6. */
  scheduledAt: number | null;
  /** Valor do caixa em centavos, informado ao concluir (etapa 4). */
  checkoutCents: number | null;
  /** Lembretes da compra agendada, em minutos antes (2880, 1440, 60, 30). */
  reminders: number[];
  finishedAt: number | null;
  items: Item[];
  createdAt: number;
  updatedAt: number;
  /**
   * Conta que criou a compra (vem do Supabase). Ausente ou igual à conta deste aparelho =
   * compra própria; diferente = compra compartilhada por um parceiro (etapa 8).
   */
  ownerId?: string | null;
};

/** Aparência escolhida em Meu perfil (tela 14c). "system" segue o aparelho. */
export type Appearance = 'system' | 'light' | 'dark';

/** Como a pessoa quer comprar (V2 · 07): montar a lista antes ou listar enquanto compra. */
export type BuyingMode = 'plan' | 'shop';

/** Chaves de registro para a sincronização: `p:<id>` (compra) ou `i:<id>` (item). */
export type RecordKey = `p:${string}` | `i:${string}`;

type State = {
  userName: string | null;
  userEmail: string | null;
  /** Foto de perfil como data URI (JPEG reduzido). null = usa a inicial do nome. */
  photoUri: string | null;
  appearance: Appearance;
  /** Última escolha na Nova compra (preferência deste aparelho). */
  buyingMode: BuyingMode;
  /** Dados pessoais opcionais: aniversário ("dd/mm") e telefone (só dígitos). */
  userBirthday: string | null;
  userPhone: string | null;
  /** O que mudou no perfil e ainda falta enviar ao Supabase (ver profile.ts). */
  pendingProfile: { name: boolean; photo: boolean; details: boolean };
  /** Compras da conta, da mais recente para a mais antiga. */
  purchases: Purchase[];
  /** Conta dona das compras guardadas aqui (id do Supabase). null = ainda de ninguém. */
  ownerId: string | null;
  /** Registros mudados no aparelho que faltam subir (valor = versão da mudança). */
  dirty: Partial<Record<RecordKey, number>>;
  /** Registros apagados no aparelho que faltam apagar no Supabase. */
  deleted: RecordKey[];
};

const STORAGE_KEY = 'rancho/estado/v1';
const INITIAL: State = {
  userName: null,
  userEmail: null,
  photoUri: null,
  userBirthday: null,
  userPhone: null,
  appearance: 'system',
  buyingMode: 'plan',
  pendingProfile: { name: false, photo: false, details: false },
  purchases: [],
  ownerId: null,
  dirty: {},
  deleted: [],
};

let state: State = INITIAL;
let hydrated = false;
let version = 0;
const listeners = new Set<() => void>();
const changeListeners = new Set<() => void>();

const notify = () => listeners.forEach((l) => l());

const persist = () => {
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {
    // Sem espaço ou armazenamento bloqueado (ex.: navegação privada): segue só na memória.
  });
};

const setState = (next: Partial<State>) => {
  state = { ...state, ...next };
  // Antes de carregar o que está salvo, gravar apagaria os dados guardados.
  if (hydrated) persist();
  notify();
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Lê um pedaço do estado. O seletor deve devolver algo estável (primitivo ou referência do estado). */
export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state), () => selector(state));
}

/** Carrega o estado salvo no aparelho. Chamado uma vez ao abrir o app. */
export async function hydrateStore(): Promise<void> {
  if (hydrated) return;
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...state, ...parseSaved(raw) };
  } catch {
    // Dado ilegível ou armazenamento indisponível: começa vazio.
  }
  hydrated = true;
  notify();
}

/** true depois que o estado salvo foi carregado. */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(subscribe, () => hydrated, () => hydrated);
}

/** Leitura fora de componentes (ex.: sincronizar o perfil). */
export function getState(): Readonly<State> {
  return state;
}

/** Avisa a cada mudança nas compras feita no aparelho (a sincronização escuta). */
export function onPurchasesChanged(listener: () => void): () => void {
  changeListeners.add(listener);
  return () => changeListeners.delete(listener);
}

// ---------------------------------------------------------------------------
// Leitura do que está salvo (inclui a versão antiga, com uma compra só).

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const intOrNull = (v: unknown) => (Number.isInteger(v) ? (v as number) : null);
const STATUSES: PurchaseStatus[] = ['scheduled', 'planning', 'shopping', 'done'];

function parseItem(raw: Record<string, unknown>, index: number, now: number): Item | null {
  if (typeof raw.name !== 'string' || !Number.isInteger(raw.quantity)) return null;
  const createdAt = num(raw.createdAt, now + index);
  return {
    id: isUuid(raw.id) ? raw.id : newId(),
    name: raw.name,
    category: typeof raw.category === 'string' ? raw.category : null,
    quantity: raw.quantity as number,
    unitPriceCents: intOrNull(raw.unitPriceCents),
    inCart: raw.inCart === true,
    cartAt: typeof raw.cartAt === 'number' ? raw.cartAt : undefined,
    createdAt,
    updatedAt: num(raw.updatedAt, createdAt),
  };
}

/** Minutos antes da compra em que o app lembra (Agenda). */
export const REMINDER_OPTIONS = [2880, 1440, 60, 30] as const;

export function parseReminders(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  return REMINDER_OPTIONS.filter((m) => raw.includes(m));
}

function parsePurchase(raw: Record<string, unknown>, now: number): Purchase | null {
  if (typeof raw.name !== 'string' || !Number.isInteger(raw.budgetCents) || !Array.isArray(raw.items)) return null;
  const items = (raw.items as Record<string, unknown>[])
    .map((i, index) => (i && typeof i === 'object' ? parseItem(i, index, now) : null))
    .filter((i): i is Item => i !== null);
  const status = STATUSES.includes(raw.status as PurchaseStatus)
    ? (raw.status as PurchaseStatus)
    : items.some((i) => i.inCart)
      ? 'shopping'
      : 'planning';
  const createdAt = num(raw.createdAt, now);
  return {
    id: isUuid(raw.id) ? raw.id : newId(),
    name: raw.name,
    budgetCents: raw.budgetCents as number,
    status,
    scheduledAt: intOrNull(raw.scheduledAt),
    checkoutCents: intOrNull(raw.checkoutCents),
    reminders: parseReminders(raw.reminders),
    finishedAt: intOrNull(raw.finishedAt),
    items,
    createdAt,
    updatedAt: num(raw.updatedAt, createdAt),
    // Dono da compra compartilhada (etapa 8): sem ele, a compra subiria em nome desta conta.
    ...(typeof raw.ownerId === 'string' ? { ownerId: raw.ownerId } : {}),
  };
}

function parseSaved(raw: string): Partial<State> {
  const saved = JSON.parse(raw) as (Partial<State> & { purchase?: unknown }) | null;
  if (!saved || typeof saved !== 'object') return {};
  const next: Partial<State> = {};
  if (typeof saved.userName === 'string') next.userName = saved.userName;
  if (typeof saved.userEmail === 'string') next.userEmail = saved.userEmail;
  if (typeof saved.photoUri === 'string') next.photoUri = saved.photoUri;
  if (typeof saved.userBirthday === 'string') next.userBirthday = saved.userBirthday;
  if (typeof saved.userPhone === 'string') next.userPhone = saved.userPhone;
  if (saved.appearance === 'light' || saved.appearance === 'dark') next.appearance = saved.appearance;
  if (saved.buyingMode === 'shop') next.buyingMode = 'shop';
  const pending = saved.pendingProfile;
  if (pending && typeof pending === 'object')
    next.pendingProfile = { name: !!pending.name, photo: !!pending.photo, details: !!pending.details };
  if (typeof saved.ownerId === 'string') next.ownerId = saved.ownerId;

  const now = Date.now();
  if (Array.isArray(saved.purchases)) {
    next.purchases = saved.purchases
      .map((p) => (p && typeof p === 'object' ? parsePurchase(p as unknown as Record<string, unknown>, now) : null))
      .filter((p): p is Purchase => p !== null);
    if (saved.dirty && typeof saved.dirty === 'object') next.dirty = saved.dirty;
    if (Array.isArray(saved.deleted)) next.deleted = saved.deleted.filter((k) => typeof k === 'string');
  } else if (saved.purchase && typeof saved.purchase === 'object') {
    // Versão antiga (uma compra só, sem conta na nuvem): vira a primeira compra da lista
    // e fica marcada para subir para a conta que entrar.
    const legacy = parsePurchase(saved.purchase as Record<string, unknown>, now);
    if (legacy) {
      next.purchases = [legacy];
      next.dirty = Object.fromEntries([`p:${legacy.id}`, ...legacy.items.map((i) => `i:${i.id}`)].map((k) => [k, 1]));
    }
  }
  return next;
}

// ---------------------------------------------------------------------------
// Mudanças nas compras: atualizam a lista, marcam o que precisa subir e avisam a sincronização.

const markDirty = (keys: RecordKey[]): State['dirty'] => {
  const dirty = { ...state.dirty };
  for (const key of keys) dirty[key] = ++version + Date.now();
  return dirty;
};

const commitPurchases = (purchases: Purchase[], changed: RecordKey[], removed: RecordKey[] = []) => {
  const dirty = markDirty(changed);
  for (const key of removed) delete dirty[key];
  setState({ purchases, dirty, deleted: removed.length ? [...state.deleted, ...removed] : state.deleted });
  changeListeners.forEach((l) => l());
};

const updatePurchase = (id: string, change: (p: Purchase) => Purchase, changed: RecordKey[] = []) => {
  const now = Date.now();
  commitPurchases(
    state.purchases.map((p) => (p.id === id ? { ...change(p), updatedAt: now } : p)),
    [`p:${id}`, ...changed],
  );
};

const updateItem = (id: string, change: (item: Item) => Item) => {
  const purchase = state.purchases.find((p) => p.items.some((i) => i.id === id));
  if (!purchase) return;
  const now = Date.now();
  updatePurchase(
    purchase.id,
    (p) => ({ ...p, items: p.items.map((i) => (i.id === id ? { ...change(i), updatedAt: now } : i)) }),
    [`i:${id}`],
  );
};

export const actions = {
  /** Entrou ou criou conta (auth.ts). Foto e dados pessoais vêm do perfil, quando houver. */
  signIn(
    name: string,
    email: string,
    photoUri: string | null = null,
    details: { birthday: string | null; phone: string | null } = { birthday: null, phone: null },
  ) {
    setState({
      userName: name,
      userEmail: email,
      photoUri,
      userBirthday: details.birthday,
      userPhone: details.phone,
      pendingProfile: INITIAL.pendingProfile,
    });
  },
  /** Dados pessoais opcionais (V2 · 5): ficam marcados até subir para o Supabase. */
  setUserDetails(birthday: string | null, phone: string | null) {
    setState({ userBirthday: birthday, userPhone: phone, pendingProfile: { ...state.pendingProfile, details: true } });
  },
  /** Nome editado no app (tela 15): fica marcado até subir para o Supabase. */
  setUserName(name: string) {
    setState({ userName: name, pendingProfile: { ...state.pendingProfile, name: true } });
  },
  /** Foto escolhida ou removida no app (tela 14b): fica marcada até subir para o Supabase. */
  setPhoto(uri: string | null) {
    setState({ photoUri: uri, pendingProfile: { ...state.pendingProfile, photo: true } });
  },
  /** Parte do perfil enviada ao Supabase. */
  profileSynced(part: 'name' | 'photo' | 'details') {
    setState({ pendingProfile: { ...state.pendingProfile, [part]: false } });
  },
  setAppearance(appearance: Appearance) {
    setState({ appearance });
  },
  /**
   * Sai da conta. A aparência é do aparelho e fica. Sem conta na nuvem (modo simulado),
   * as compras também ficam: este aparelho tem a única cópia. Com conta, elas já estão
   * no Supabase (a sincronização tenta subir o que falta antes de sair) e voltam ao entrar.
   */
  signOut(keepPurchases: boolean) {
    const keep = keepPurchases
      ? { purchases: state.purchases, ownerId: state.ownerId, dirty: state.dirty, deleted: state.deleted }
      : {};
    setState({ ...INITIAL, appearance: state.appearance, buyingMode: state.buyingMode, ...keep });
  },
  /** Exclui a conta: apaga tudo o que está guardado no aparelho. */
  deleteAccount() {
    setState(INITIAL);
    AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
  },
  /**
   * Cria a compra (tela 7) e devolve o id. `mode`: "plan" abre a Montagem; "shop" já começa
   * No mercado. Com `template`, copia a lista: tudo em Pendentes, sem preço.
   */
  createPurchase(name: string, budgetCents: number, mode: BuyingMode = 'plan', template?: Purchase): string {
    const now = Date.now();
    const items: Item[] = (template ? inListOrder(template) : []).map((i, index) => ({
      id: newId(),
      name: i.name,
      category: i.category,
      quantity: i.quantity,
      unitPriceCents: null,
      inCart: false,
      createdAt: now + index,
      updatedAt: now + index,
    }));
    const purchase: Purchase = {
      id: newId(),
      name,
      budgetCents,
      status: mode === 'shop' ? 'shopping' : 'planning',
      scheduledAt: null,
      checkoutCents: null,
      reminders: [],
      finishedAt: null,
      items,
      createdAt: now,
      updatedAt: now,
    };
    commitPurchases([purchase, ...state.purchases], [`p:${purchase.id}`, ...items.map((i) => `i:${i.id}` as const)]);
    setState({ buyingMode: mode });
    return purchase.id;
  },
  /** Agendar compra (Agenda): nasce Agendada, com a data e os lembretes; abre na Montagem. */
  schedulePurchase(name: string, budgetCents: number, scheduledAt: number, reminders: number[]): string {
    const now = Date.now();
    const purchase: Purchase = {
      id: newId(),
      name,
      budgetCents,
      status: 'scheduled',
      scheduledAt,
      checkoutCents: null,
      reminders: parseReminders(reminders),
      finishedAt: null,
      items: [],
      createdAt: now,
      updatedAt: now,
    };
    commitPurchases([purchase, ...state.purchases], [`p:${purchase.id}`]);
    return purchase.id;
  },
  /** "Começar a compra": sai da Montagem e vai para No mercado. */
  startShopping(id: string) {
    updatePurchase(id, (p) => ({ ...p, status: 'shopping' }));
  },
  /** Exclui a compra e os itens dela (no Supabase, os itens saem junto com a compra). */
  deletePurchase(id: string) {
    const purchase = state.purchases.find((p) => p.id === id);
    if (!purchase) return;
    const dirty = { ...state.dirty };
    for (const key of [`p:${id}`, ...purchase.items.map((i) => `i:${i.id}`)] as RecordKey[]) delete dirty[key];
    setState({
      purchases: state.purchases.filter((p) => p.id !== id),
      dirty,
      deleted: [...state.deleted, `p:${id}`],
    });
    changeListeners.forEach((l) => l());
  },
  addItem(purchaseId: string, item: Pick<Item, 'name' | 'quantity' | 'unitPriceCents'> & { category?: string | null }) {
    const now = Date.now();
    const next: Item = { category: null, ...item, id: newId(), inCart: false, createdAt: now, updatedAt: now };
    updatePurchase(purchaseId, (p) => ({ ...p, items: [...p.items, next] }), [`i:${next.id}`]);
  },
  /** Montagem (Editar item): nome, quantidade, preço estimado e categoria. */
  editItem(id: string, change: Pick<Item, 'name' | 'quantity' | 'unitPriceCents' | 'category'>) {
    updateItem(id, (i) => ({ ...i, ...change }));
  },
  /** "Remover da lista": o item sai da compra (e do Supabase). */
  removeItem(id: string) {
    const purchase = state.purchases.find((p) => p.items.some((i) => i.id === id));
    if (!purchase) return;
    const now = Date.now();
    commitPurchases(
      state.purchases.map((p) =>
        p.id === purchase.id ? { ...p, items: p.items.filter((i) => i.id !== id), updatedAt: now } : p,
      ),
      [`p:${purchase.id}`],
      [`i:${id}`],
    );
  },
  /**
   * Tela 11 (ou o círculo / "Carrinho" ao arrastar): põe no carrinho, que mostra o último
   * colocado no topo. Sem preço, entra sem somar no gasto.
   */
  putInCart(id: string, quantity: number, unitPriceCents: number | null) {
    updateItem(id, (i) => ({ ...i, quantity, unitPriceCents, inCart: true, cartAt: Date.now() }));
    // O primeiro item no carrinho marca que a compra começou.
    const purchase = state.purchases.find((p) => p.items.some((i) => i.id === id));
    if (purchase?.status === 'planning') updatePurchase(purchase.id, (p) => ({ ...p, status: 'shopping' }));
  },
  /** Tela 11, item do carrinho: corrige quantidade e preço sem mudar a ordem. */
  updateCartItem(id: string, quantity: number, unitPriceCents: number) {
    updateItem(id, (i) => ({ ...i, quantity, unitPriceCents }));
  },
  returnToPending(id: string) {
    updateItem(id, (i) => ({ ...i, inCart: false, cartAt: undefined }));
  },
  /** Tela 13: a compra vira finalizada e vai para o histórico. */
  /** Concluir (V2 · 13): guarda quanto deu no caixa e a compra vira finalizada. */
  concludePurchase(id: string, checkoutCents: number) {
    const now = Date.now();
    updatePurchase(id, (p) => ({ ...p, status: 'done', finishedAt: now, checkoutCents }));
  },

  // Usadas pela sincronização (src/lib/sync.ts).

  /** Esta conta passa a ser dona das compras guardadas no aparelho. */
  adoptPurchases(ownerId: string) {
    if (state.ownerId === ownerId) return;
    if (state.ownerId === null) setState({ ownerId });
    // Compras de outra conta que ficaram no aparelho não sobem para esta.
    else setState({ ownerId, purchases: [], dirty: {}, deleted: [] });
  },
  /**
   * A compra sai só deste aparelho, sem apagar no Supabase: saiu de uma compra compartilhada
   * ou perdeu o acesso a ela (o parceiro tirou ou a parceria acabou).
   */
  forgetPurchase(id: string) {
    const purchase = state.purchases.find((p) => p.id === id);
    if (!purchase) return;
    const dirty = { ...state.dirty };
    for (const key of [`p:${id}`, ...purchase.items.map((i) => `i:${i.id}`)] as RecordKey[]) delete dirty[key];
    setState({ purchases: state.purchases.filter((p) => p.id !== id), dirty });
  },
  /** O que subiu: limpa as marcas que não mudaram desde o envio. */
  pushed(sent: State['dirty'], deleted: RecordKey[]) {
    const dirty = { ...state.dirty };
    for (const [key, v] of Object.entries(sent) as [RecordKey, number][]) if (dirty[key] === v) delete dirty[key];
    setState({ dirty, deleted: state.deleted.filter((k) => !deleted.includes(k)) });
  },
  /** O que veio do Supabase, já misturado com o que ainda não subiu (sync.ts). */
  pulled(purchases: Purchase[]) {
    setState({ purchases });
  },
};

// ---------------------------------------------------------------------------
// Leituras.

/** Compra criada por outra conta (compartilhada comigo). */
export const isSharedWithMe = (p: Purchase, accountId: string | null) =>
  !!p.ownerId && !!accountId && p.ownerId !== accountId;

/** Em montagem ou comprando: o selo "Em andamento". */
export const isInProgress = (p: Purchase) => p.status === 'planning' || p.status === 'shopping';

/** Ordem do Início: em andamento (a mais nova primeiro), agendadas (a mais próxima) e finalizadas (a mais recente). */
export function compareForHome(a: Purchase, b: Purchase): number {
  const rank = (p: Purchase) => (isInProgress(p) ? 0 : p.status === 'scheduled' ? 1 : 2);
  if (rank(a) !== rank(b)) return rank(a) - rank(b);
  if (a.status === 'scheduled') return (a.scheduledAt ?? a.createdAt) - (b.scheduledAt ?? b.createdAt);
  if (a.status === 'done') return (b.finishedAt ?? b.updatedAt) - (a.finishedAt ?? a.updatedAt);
  return b.createdAt - a.createdAt;
}

/** A compra pelo id (rota /compra?id=). */
export const purchaseById = (id: string | undefined) => (s: State) =>
  (id ? s.purchases.find((p) => p.id === id) : undefined) ?? null;

/** Gasto = soma dos itens no carrinho que têm preço. */
export function spentCents(purchase: Purchase): number {
  return purchase.items.reduce(
    (sum, i) => (i.inCart && i.unitPriceCents != null ? sum + subtotal(i.quantity, i.unitPriceCents) : sum),
    0,
  );
}

/** Pendentes na ordem em que foram adicionados. */
export function pendingItems(purchase: Purchase): Item[] {
  return purchase.items.filter((i) => !i.inCart).sort((a, b) => a.createdAt - b.createdAt);
}

/** Para copiar a lista: pendentes e itens do carrinho, na ordem em que entraram. */
function inListOrder(purchase: Purchase): Item[] {
  return [...purchase.items].sort((a, b) => a.createdAt - b.createdAt);
}

/** No carrinho, o último colocado primeiro. */
export function cartItems(purchase: Purchase): Item[] {
  return purchase.items.filter((i) => i.inCart).sort((a, b) => (b.cartAt ?? 0) - (a.cartAt ?? 0));
}

/** Primeiro nome para a saudação ("Dylan Xavier" → "Dylan"). */
export function firstName(name: string | null): string {
  return (name ?? '').trim().split(/\s+/)[0] ?? '';
}
