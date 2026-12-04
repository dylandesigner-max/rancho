// Lembretes por push (etapa 7). No app nativo ainda não existe: só no PWA (ver push.web.ts).

export type PushStatus = 'on' | 'off' | 'blocked' | 'install' | 'unsupported';

export function usePushStatus(): PushStatus | null {
  return 'unsupported';
}
export async function refreshPushStatus(): Promise<PushStatus> {
  return 'unsupported';
}
export async function pushOffer(): Promise<'off' | 'install' | null> {
  return null;
}
export function markPushAsked(): void {}
export async function enablePush(): Promise<PushStatus> {
  return 'unsupported';
}
export async function disablePush(): Promise<void> {}
export async function syncPushSubscription(): Promise<void> {}
export async function forgetPushSubscription(): Promise<void> {}
