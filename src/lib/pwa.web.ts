import { useSyncExternalStore } from 'react';

// PWA: service worker (abrir offline), aviso de versão nova e cor da barra.

let waiting: ServiceWorker | null = null;
let updateRequested = false;
const listeners = new Set<() => void>();
const setWaiting = (worker: ServiceWorker | null) => {
  waiting = worker;
  listeners.forEach((l) => l());
};

/**
 * Registra o service worker (`/sw.js`, gerado por `scripts/build-pwa.mjs` no
 * `npm run build:web`) para o app abrir sem internet no mercado. Fica de fora no
 * modo de desenvolvimento, onde o cache atrapalharia o recarregamento.
 */
export function registerServiceWorker(): void {
  if (__DEV__ || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  sw.register('/sw.js')
    .then((registration) => {
      // Versão nova já baixada e esperando (só conta se já existe uma versão rodando).
      if (registration.waiting && sw.controller) setWaiting(registration.waiting);
      registration.addEventListener('updatefound', () => {
        const next = registration.installing;
        next?.addEventListener('statechange', () => {
          if (next.state === 'installed' && sw.controller) setWaiting(next);
        });
      });
      // No iPhone o PWA quase não recarrega: procura versão nova sempre que volta para a tela.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    })
    .catch(() => {
      // Sem service worker o app funciona igual, só não abre offline.
    });
  // Quando a versão nova assume (depois de "Atualizar"), recarrega uma vez já com ela.
  sw.addEventListener('controllerchange', () => {
    if (!updateRequested) return;
    updateRequested = false;
    window.location.reload();
  });
  // Pede ao navegador para não apagar os dados guardados quando faltar espaço.
  navigator.storage?.persist?.().catch(() => {});
}

/** true quando há uma versão nova do app pronta para assumir. */
export function useUpdateReady(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => waiting !== null,
    () => false,
  );
}

/** "Atualizar": a versão nova assume e o app recarrega nela. */
export function applyUpdate(): void {
  if (!waiting) return;
  updateRequested = true;
  waiting.postMessage('SKIP_WAITING');
}

/**
 * Cor da barra do navegador/PWA e fundo da página. O HTML gerado traz uma cor por
 * modo do aparelho (media query); com Aparência fixa em Claro ou Escuro, a cor
 * passa a ser a do app, sem media query.
 */
export function applyThemeColor(color: string): void {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', color);
    meta.removeAttribute('media');
  });
  document.body.style.backgroundColor = color;
}

// ---------------------------------------------------------------------------
// Convite para instalar o app (Figma: Prototype → PWA · Instalar o app).
//
// Só no navegador do celular, nunca no app já instalado. Aparece uma vez por abertura:
// "Entendi", X ou tocar fora fecham e ele volta na próxima abertura; "Agora não" não
// mostra mais neste aparelho. iPhone: passo a passo do Safari (o iOS não deixa o site
// instalar sozinho). Android: botão que chama o instalador do Chrome.

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/** Qual convite mostrar: passos do Safari, botão do instalador ou nenhum. */
export type InstallInvite = 'ios' | 'prompt' | null;

const NEVER_KEY = 'rancho/instalar/nao-mostrar';
let installEvent: InstallPromptEvent | null = null;
let closedThisOpening = false;
/** Aberto por um botão ("Como instalar"): aparece em qualquer tela, mesmo depois de "Agora não". */
let forced = false;
const inviteListeners = new Set<() => void>();
const notifyInvite = () => inviteListeners.forEach((l) => l());

const readNever = () => {
  try {
    return localStorage.getItem(NEVER_KEY) === '1';
  } catch {
    return false;
  }
};
const saveNever = () => {
  try {
    localStorage.setItem(NEVER_KEY, '1');
  } catch {
    // Armazenamento bloqueado: some só nesta abertura.
  }
};

if (typeof window !== 'undefined') {
  // O Chrome avisa (uma vez, logo depois de abrir) que o site pode ser instalado.
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    installEvent = event as InstallPromptEvent;
    notifyInvite();
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    saveNever();
    notifyInvite();
  });
}

function currentInvite(auto: boolean): InstallInvite {
  if (typeof window === 'undefined') return null;
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (forced) return ios ? 'ios' : installEvent ? 'prompt' : null;
  if (!auto || closedThisOpening || readNever()) return null;
  // Só celular e tablet (dedo), não computador.
  if (!window.matchMedia?.('(pointer: coarse)').matches) return null;
  if (ios) return 'ios';
  return installEvent ? 'prompt' : null;
}

/** `auto`: pode aparecer sozinho nesta tela (só no Início). Aberto por botão, aparece em qualquer uma. */
export function useInstallInvite(auto: boolean): InstallInvite {
  return useSyncExternalStore(
    (l) => {
      inviteListeners.add(l);
      return () => inviteListeners.delete(l);
    },
    () => currentInvite(auto),
    () => null,
  );
}

/** "Como instalar" (folha e tela de Lembretes): abre o convite agora. */
export function openInstallInvite(): void {
  forced = true;
  notifyInvite();
}

/** "Entendi", X ou tocar fora: fecha e volta na próxima abertura. */
export function closeInstallInvite(): void {
  closedThisOpening = true;
  forced = false;
  notifyInvite();
}

/** "Agora não": não mostra mais neste aparelho. */
export function neverShowInstallInvite(): void {
  saveNever();
  closeInstallInvite();
}

/** "Instalar o app" (Android): abre o instalador do navegador. */
export async function promptInstall(): Promise<void> {
  const event = installEvent;
  closeInstallInvite();
  if (!event) return;
  installEvent = null;
  await event.prompt().catch(() => {});
}
