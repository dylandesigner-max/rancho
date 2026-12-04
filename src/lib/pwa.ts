// No app nativo não há service worker nem barra do navegador. Ver `pwa.web.ts`.

export function registerServiceWorker(): void {}

/** Atualizações do app nativo vêm pela loja ou pelo EAS Update, não por este aviso. */
export function useUpdateReady(): boolean {
  return false;
}

export function applyUpdate(): void {}

export function applyThemeColor(_color: string): void {}

// O convite para instalar só existe na web (ver `pwa.web.ts`).
export type InstallInvite = 'ios' | 'prompt' | null;
export function useInstallInvite(_auto: boolean): InstallInvite {
  return null;
}
export function openInstallInvite(): void {}
export function closeInstallInvite(): void {}
export function neverShowInstallInvite(): void {}
export async function promptInstall(): Promise<void> {}
