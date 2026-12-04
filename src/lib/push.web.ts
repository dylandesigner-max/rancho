import { useSyncExternalStore } from 'react';

import { supabase } from './supabase';

// Lembretes por push no PWA (etapa 7; Figma V2 · 7 · Lembretes).
//
// O aparelho se inscreve no serviço de push do navegador com a chave pública VAPID
// (EXPO_PUBLIC_VAPID_PUBLIC_KEY) e guarda a inscrição no Supabase (save_push_subscription).
// Quem manda os avisos é o Worker da Cloudflare (worker/reminders.js).
//
// Sem a chave ou sem Supabase (modo simulado), ligar só pede a permissão do sistema e
// guarda a escolha no aparelho: dá para ver as telas, mas nenhum aviso chega.

export type PushStatus = 'on' | 'off' | 'blocked' | 'install' | 'unsupported';

const VAPID_PUBLIC_KEY = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY?.trim() ?? '';
const real = () => !!VAPID_PUBLIC_KEY && !!supabase;

const ASKED_KEY = 'rancho/lembretes/perguntou';
const SIMULATED_KEY = 'rancho/lembretes/simulado';

const read = (key: string) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};
const write = (key: string, on: boolean) => {
  try {
    if (on) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    // Armazenamento bloqueado: vale só nesta abertura.
  }
};

let status: PushStatus | null = null;
const listeners = new Set<() => void>();
const setStatus = (next: PushStatus) => {
  status = next;
  listeners.forEach((l) => l());
  return next;
};

const isIOS = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** Service worker pronto (o de produção; no `expo start` não há, e o push fica indisponível). */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  const existing = await navigator.serviceWorker.getRegistration().catch(() => undefined);
  if (!existing) return null;
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000));
  return Promise.race([navigator.serviceWorker.ready, timeout]);
}

function keyBytes(b64url: string): Uint8Array<ArrayBuffer> {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function save(sub: PushSubscription): Promise<void> {
  if (!supabase) return;
  const json = sub.toJSON();
  const { error } = await supabase.rpc('save_push_subscription', {
    p_endpoint: sub.endpoint,
    p_p256dh: json.keys?.p256dh ?? '',
    p_auth: json.keys?.auth ?? '',
    p_time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? '',
  });
  // Sem internet ou sem a migração: tenta de novo na próxima abertura (syncPushSubscription).
  if (error) console.log('Lembretes: inscrição não subiu', error.message);
}

async function compute(): Promise<PushStatus> {
  if (typeof window === 'undefined') return 'unsupported';
  // iPhone pelo Safari: o push só existe com o app na Tela de Início (iOS 16.4+).
  if (isIOS() && !isStandalone()) return 'install';
  if (!('Notification' in window) || !('PushManager' in window) || !('serviceWorker' in navigator)) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  if (!real()) return Notification.permission === 'granted' && read(SIMULATED_KEY) ? 'on' : 'off';
  const reg = await registration();
  if (!reg) return 'unsupported';
  const sub = await reg.pushManager.getSubscription().catch(() => null);
  return sub && Notification.permission === 'granted' ? 'on' : 'off';
}

/** Situação deste aparelho; null enquanto confere. */
export function usePushStatus(): PushStatus | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      if (status === null) void refreshPushStatus();
      return () => listeners.delete(l);
    },
    () => status,
    () => null,
  );
}

/** Confere de novo (ex.: a pessoa mudou a permissão nos Ajustes). */
export async function refreshPushStatus(): Promise<PushStatus> {
  return setStatus(await compute().catch(() => 'unsupported' as const));
}

/**
 * Depois de agendar com lembrete: qual folha oferecer (Ativar ou Instalar), ou null.
 * Só uma vez por aparelho e só se a pessoa ainda não decidiu sobre notificações.
 */
export async function pushOffer(): Promise<'off' | 'install' | null> {
  if (read(ASKED_KEY)) return null;
  const s = await refreshPushStatus();
  if (s === 'install') return 'install';
  if (s === 'off' && Notification.permission === 'default') return 'off';
  return null;
}

/** "Agora não", fechar ou ativar: a folha não volta (dá para ativar no Perfil). */
export function markPushAsked(): void {
  write(ASKED_KEY, true);
}

/** Pede a permissão do sistema e inscreve este aparelho. */
export async function enablePush(): Promise<PushStatus> {
  markPushAsked();
  const permission = await Notification.requestPermission().catch(() => 'denied' as NotificationPermission);
  if (permission !== 'granted') return refreshPushStatus();
  if (!real()) {
    write(SIMULATED_KEY, true);
    return refreshPushStatus();
  }
  try {
    const reg = await registration();
    if (!reg) return setStatus('unsupported');
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
    await save(sub);
  } catch (error) {
    console.log('Lembretes: não deu para inscrever', error);
  }
  return refreshPushStatus();
}

/** Desliga só neste aparelho: cancela a inscrição e tira da conta. */
export async function disablePush(): Promise<void> {
  write(SIMULATED_KEY, false);
  if (real()) {
    const reg = await registration();
    const sub = await reg?.pushManager.getSubscription().catch(() => null);
    if (sub) {
      await supabase!.from('push_subscriptions').delete().eq('endpoint', sub.endpoint).then(
        () => {},
        () => {},
      );
      await sub.unsubscribe().catch(() => false);
    }
  }
  await refreshPushStatus();
}

/** Ao abrir o app com conta: sobe de novo a inscrição (conta, chaves e fuso em dia). */
export async function syncPushSubscription(): Promise<void> {
  if (!real() || typeof window === 'undefined' || !('PushManager' in window)) return;
  if (Notification.permission !== 'granted') return;
  const reg = await registration();
  const sub = await reg?.pushManager.getSubscription().catch(() => null);
  if (sub) await save(sub);
}

/** Ao sair da conta: este aparelho para de receber os lembretes dela. */
export async function forgetPushSubscription(): Promise<void> {
  if (typeof window === 'undefined') return;
  write(ASKED_KEY, false);
  await disablePush().catch(() => {});
}
