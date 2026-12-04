import { categoryOf, type CategoryKey } from './categories';
import { MONTHS } from './dates';
import { formatBRL, subtotal } from './money';
import type { Purchase } from './store';

// Dashboard por categoria (Figma: V2 · 6). Base = soma do app: itens no carrinho com preço.
// Tudo em centavos inteiros.

export type CategorySpend = {
  key: CategoryKey;
  label: string;
  cents: number;
  items: number;
  /** Percentual da soma; os de uma compra somam 100. */
  percent: number;
};

export type Trend = 'up' | 'down' | 'neutral';

/** Diferença abaixo disso (R$ 1) conta como igual. */
const SAME_CENTS = 100;

/** Gasto por categoria, do maior para o menor (empate: mais itens, depois nome). */
export function categorySpend(p: Purchase): CategorySpend[] {
  const map = new Map<CategoryKey, CategorySpend>();
  for (const i of p.items) {
    if (!i.inCart || i.unitPriceCents == null) continue;
    const c = categoryOf(i.category);
    const row = map.get(c.key) ?? { key: c.key, label: c.label, cents: 0, items: 0, percent: 0 };
    row.cents += subtotal(i.quantity, i.unitPriceCents);
    row.items += 1;
    map.set(c.key, row);
  }
  const rows = [...map.values()].filter((r) => r.cents > 0);
  const total = rows.reduce((s, r) => s + r.cents, 0);
  if (total === 0) return [];
  // Maiores restos: os percentuais inteiros fecham 100.
  const parts = rows.map((r) => ({ r, exact: (r.cents * 100) / total }));
  for (const x of parts) x.r.percent = Math.floor(x.exact);
  let missing = 100 - parts.reduce((s, x) => s + x.r.percent, 0);
  for (const x of [...parts].sort((a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)))) {
    if (missing <= 0) break;
    x.r.percent += 1;
    missing -= 1;
  }
  return rows.sort((a, b) => b.cents - a.cents || b.items - a.items || a.label.localeCompare(b.label, 'pt-BR'));
}

/** A compra finalizada mais recente antes desta (que tenha gasto por categoria), ou null. */
export function previousDone(purchases: Purchase[], p: Purchase): Purchase | null {
  const end = p.finishedAt ?? p.updatedAt;
  let best: Purchase | null = null;
  for (const o of purchases) {
    if (o.id === p.id || o.status !== 'done') continue;
    const t = o.finishedAt ?? o.updatedAt;
    if (t >= end || categorySpend(o).length === 0) continue;
    if (!best || t > (best.finishedAt ?? best.updatedAt)) best = o;
  }
  return best;
}

/** Comparação de uma categoria com a compra anterior. */
export function compareCategory(
  cents: number,
  previousCents: number | null,
  previousMonth: string,
): { trend: Trend; label: string } {
  if (previousCents == null) return { trend: 'neutral', label: `Não teve em ${previousMonth}` };
  const diff = cents - previousCents;
  if (Math.abs(diff) < SAME_CENTS) return { trend: 'neutral', label: `Igual a ${previousMonth}` };
  return diff > 0
    ? { trend: 'up', label: `${formatBRL(diff)} a mais` }
    : { trend: 'down', label: `${formatBRL(-diff)} a menos` };
}

/** Mês (por extenso) em que a compra foi concluída. */
export const doneMonth = (p: Purchase) => MONTHS[new Date(p.finishedAt ?? p.updatedAt).getMonth()];
