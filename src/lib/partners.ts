import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import { actions, getState } from './store';
import { supabase } from './supabase';
import { onOutsideChange, syncPurchases } from './sync';

// Parceiros e compras compartilhadas (etapa 8; Figma V2 · 8 · Parceiros).
//
// Tudo passa pelas funções do Supabase (supabase/migrations/20261205120000_parceiros.sql):
// list_partners, invite_partner, respond_partner_invite, remove_partnership,
// list_purchase_people, share_purchase, respond_purchase_invite e leave_purchase.
// O resultado fica guardado no aparelho para abrir sem internet; atualiza ao abrir as
// telas, ao voltar para o app e quando o Supabase avisa de uma mudança (tempo real).
//
// Sem Supabase (modo simulado), as mudanças ficam só neste aparelho.

export type Partner = { id: string; userId: string; name: string; email: string };
export type SentInvite = { id: string; email: string };
export type ReceivedInvite = { id: string; userId: string; name: string; email: string };
export type PersonRole = 'owner' | 'member' | 'invited';
export type PurchasePerson = { userId: string; role: PersonRole; name: string; email: string };
export type PurchaseInvite = {
  purchaseId: string;
  name: string;
  scheduledAt: number | null;
  budgetCents: number;
  /** Quem convidou (quem criou a compra). */
  from: string;
};

type PartnersState = {
  partners: Partner[];
  sent: SentInvite[];
  received: ReceivedInvite[];
  /** Pessoas de cada compra que esta conta vê (quem criou, quem está e quem foi convidado). */
  people: Record<string, PurchasePerson[]>;
  /** Convites de compra recebidos e ainda sem resposta. */
  purchaseInvites: PurchaseInvite[];
};

const STORAGE_KEY = 'rancho/parceiros/v1';
const EMPTY: PartnersState = { partners: [], sent: [], received: [], people: {}, purchaseInvites: [] };

let state: PartnersState = EMPTY;
let hydrated: Promise<void> | null = null;
const listeners = new Set<() => void>();

function setState(next: Partial<PartnersState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
  AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
}

function hydrate(): Promise<void> {
  hydrated ??= AsyncStorage.getItem(STORAGE_KEY)
    .then((raw) => {
      if (!raw) return;
      const saved = JSON.parse(raw) as Partial<PartnersState>;
      state = { ...EMPTY, ...saved };
      listeners.forEach((l) => l());
    })
    .catch(() => {});
  return hydrated;
}

/** Lê um pedaço do estado. O seletor deve devolver algo estável (primitivo ou referência do estado). */
export function usePartners<T>(selector: (s: PartnersState) => T): T {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      void hydrate();
      return () => listeners.delete(l);
    },
    () => selector(state),
    () => selector(state),
  );
}

/** Nome para mostrar (sem nome no perfil, o e-mail). */
export const displayName = (p: { name: string; email: string }) => p.name.trim() || p.email;

const firstName = (p: { name: string; email: string }) => displayName(p).split(/\s+/)[0];

/** "Com Ana Souza", "Com Ana e Bruno", "Com Ana, Bruno e Carla" (quem está na compra, sem mim). */
export function sharedWithLabel(people: PurchasePerson[] | undefined, accountId: string | null): string | null {
  const others = (people ?? []).filter((p) => p.role !== 'invited' && p.userId !== accountId);
  if (others.length === 0) return null;
  if (others.length === 1) return `Com ${displayName(others[0])}`;
  const names = others.map(firstName);
  return `Com ${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

/** Mesmo formato da validação do banco. */
export const isValidEmail = (email: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());

type Result = { ok: true } | { ok: false; message: string };
const OFFLINE = 'Não deu para falar com o Rancho. Confira a internet e tente de novo.';
const fail = (): Result => ({ ok: false, message: OFFLINE });

type PartnerRow = { id: string; kind: 'partner' | 'sent' | 'received'; user_id: string | null; name: string; email: string };
type PersonRow = {
  purchase_id: string;
  user_id: string;
  role: PersonRole;
  name: string;
  email: string;
  purchase_name: string;
  scheduled_at: string | null;
  budget_cents: number;
};

let refreshing: Promise<void> | null = null;

/** Busca parceiros, convites e as pessoas de cada compra. Nunca lança erro. */
export function refreshPartners(): Promise<void> {
  if (!supabase) return hydrate();
  refreshing ??= (async () => {
    await hydrate();
    try {
      const { data: session } = await supabase!.auth.getSession();
      const me = session.session?.user.id;
      if (!me) return;
      const [partners, people] = await Promise.all([
        supabase!.rpc('list_partners'),
        supabase!.rpc('list_purchase_people'),
      ]);
      if (partners.error || people.error) return;
      const rows = (partners.data ?? []) as PartnerRow[];
      const byPurchase: Record<string, PurchasePerson[]> = {};
      const invites: PurchaseInvite[] = [];
      for (const r of (people.data ?? []) as PersonRow[]) {
        (byPurchase[r.purchase_id] ??= []).push({ userId: r.user_id, role: r.role, name: r.name, email: r.email });
      }
      for (const [purchaseId, list] of Object.entries(byPurchase)) {
        if (!list.some((p) => p.userId === me && p.role === 'invited')) continue;
        const owner = list.find((p) => p.role === 'owner');
        const row = ((people.data ?? []) as PersonRow[]).find((r) => r.purchase_id === purchaseId)!;
        invites.push({
          purchaseId,
          name: row.purchase_name,
          scheduledAt: row.scheduled_at ? Date.parse(row.scheduled_at) : null,
          budgetCents: row.budget_cents,
          from: owner ? displayName(owner) : '',
        });
      }
      setState({
        partners: rows
          .filter((r) => r.kind === 'partner')
          .map((r) => ({ id: r.id, userId: r.user_id!, name: r.name, email: r.email })),
        sent: rows.filter((r) => r.kind === 'sent').map((r) => ({ id: r.id, email: r.email })),
        received: rows
          .filter((r) => r.kind === 'received')
          .map((r) => ({ id: r.id, userId: r.user_id!, name: r.name, email: r.email })),
        people: byPurchase,
        purchaseInvites: invites,
      });
    } catch {
      // Sem internet: fica o que estava guardado.
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

onOutsideChange(() => void refreshPartners());

/** Chama uma função do Supabase e atualiza a lista. Sem Supabase, aplica `simulate`. */
async function call(fn: string, args: Record<string, unknown>, simulate: () => void): Promise<Result> {
  await hydrate();
  if (!supabase) {
    simulate();
    return { ok: true };
  }
  try {
    const { error } = await supabase.rpc(fn, args);
    if (error) return fail();
  } catch {
    return fail();
  }
  await refreshPartners();
  return { ok: true };
}

const simId = () => `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Convidar pelo e-mail. A resposta não diz se a pessoa tem conta. */
export function invitePartner(email: string): Promise<Result> {
  const target = email.trim().toLowerCase();
  if (!isValidEmail(target)) return Promise.resolve({ ok: false, message: 'Confira o e-mail.' });
  return call('invite_partner', { p_email: target }, () => {
    if (target === getState().userEmail?.toLowerCase() || state.sent.some((s) => s.email === target)) return;
    setState({ sent: [...state.sent, { id: simId(), email: target }] });
  });
}

/** Aceitar ou recusar um convite de parceria. */
export function respondPartnerInvite(id: string, accept: boolean): Promise<Result> {
  return call('respond_partner_invite', { p_id: id, p_accept: accept }, () => {
    const invite = state.received.find((r) => r.id === id);
    setState({
      received: state.received.filter((r) => r.id !== id),
      partners: accept && invite ? [...state.partners, invite] : state.partners,
    });
  });
}

/** Remover um parceiro ou cancelar um convite enviado. */
export function removePartnership(id: string): Promise<Result> {
  return call('remove_partnership', { p_id: id }, () => {
    const partner = state.partners.find((p) => p.id === id);
    const people = { ...state.people };
    if (partner) {
      for (const [purchaseId, list] of Object.entries(people)) {
        people[purchaseId] = list.filter((p) => p.userId !== partner.userId);
      }
    }
    setState({
      partners: state.partners.filter((p) => p.id !== id),
      sent: state.sent.filter((s) => s.id !== id),
      people,
    });
  }).then(async (result) => {
    // Compras do ex-parceiro saem deste aparelho.
    if (result.ok) await syncPurchases();
    return result;
  });
}

/** Quem criou a compra escolhe os parceiros (marcados recebem convite; desmarcados saem). */
export function sharePurchase(purchaseId: string, userIds: string[]): Promise<Result> {
  return call('share_purchase', { p_purchase: purchaseId, p_users: userIds }, () => {
    const current = state.people[purchaseId] ?? [];
    const me = getState().ownerId ?? 'eu';
    const owner = current.find((p) => p.role === 'owner') ?? {
      userId: me,
      role: 'owner' as const,
      name: getState().userName ?? '',
      email: getState().userEmail ?? '',
    };
    const others = userIds.map((userId) => {
      const existing = current.find((p) => p.userId === userId);
      if (existing) return existing;
      const partner = state.partners.find((p) => p.userId === userId)!;
      return { userId, role: 'invited' as const, name: partner.name, email: partner.email };
    });
    setState({ people: { ...state.people, [purchaseId]: [owner, ...others] } });
  });
}

/** Aceitar (a compra entra na lista) ou recusar o convite para uma compra. */
export async function respondPurchaseInvite(purchaseId: string, accept: boolean): Promise<Result> {
  const result = await call('respond_purchase_invite', { p_purchase: purchaseId, p_accept: accept }, () => {
    setState({ purchaseInvites: state.purchaseInvites.filter((i) => i.purchaseId !== purchaseId) });
  });
  if (result.ok && accept) await syncPurchases();
  return result;
}

/** Sair de uma compra de outra pessoa: ela some deste aparelho (continua com quem criou). */
export async function leavePurchase(purchaseId: string): Promise<Result> {
  const result = await call('leave_purchase', { p_purchase: purchaseId }, () => {});
  if (result.ok) {
    actions.forgetPurchase(purchaseId);
    const people = { ...state.people };
    delete people[purchaseId];
    setState({ people });
  }
  return result;
}

/** Saiu da conta: esquece parceiros e convites deste aparelho. */
export function clearPartners(): void {
  setState(EMPTY);
}
