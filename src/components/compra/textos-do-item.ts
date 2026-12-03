import { formatBRL, subtotal } from '@/lib/money';
import type { Item } from '@/lib/store';

// Textos das linhas de item (ItemRow) na Montagem e No mercado.

/** "12 un. · R$ 5,99 cada" ou "3 un. · sem preço". */
export const plannedDetail = (i: Item) =>
  `${i.quantity} un. · ${i.unitPriceCents != null ? `${formatBRL(i.unitPriceCents)} cada` : 'sem preço'}`;

/** No carrinho: "12 × R$ 5,99" (sem preço: "3 un. · sem preço"). */
export const cartDetail = (i: Item) =>
  i.unitPriceCents != null ? `${i.quantity} × ${formatBRL(i.unitPriceCents)}` : `${i.quantity} un. · sem preço`;

/** Valor à direita: estimado (pendente) ou subtotal (carrinho). Sem preço, nada. */
export const itemTotal = (i: Item) =>
  i.unitPriceCents != null ? formatBRL(subtotal(i.quantity, i.unitPriceCents)) : undefined;
