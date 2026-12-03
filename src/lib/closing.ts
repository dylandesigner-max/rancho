import { formatBRL } from './money';

// Fechamento (V2 · 18): orçamento vs. valor do caixa. Tudo em centavos inteiros.

/**
 * Percentual de controle: dentro do orçamento = 100; acima, cai na proporção
 * (orçamento R$ 900, caixa R$ 1.000 → 90).
 */
export function controlPercent(budgetCents: number, checkoutCents: number): number {
  if (checkoutCents <= budgetCents || checkoutCents <= 0) return 100;
  return Math.floor((budgetCents * 100) / checkoutCents);
}

/** Título e frase do cartão do gauge. */
export function closingMessage(budgetCents: number, checkoutCents: number) {
  const diff = budgetCents - checkoutCents;
  if (diff >= 0) {
    return {
      title: 'Dentro do orçamento',
      line: diff === 0 ? 'Gastou exatamente o orçamento.' : `Sobraram ${formatBRL(diff)} do orçamento.`,
    };
  }
  return { title: 'Passou do orçamento', line: `O caixa deu ${formatBRL(-diff)} acima do orçamento.` };
}

/** Diferença entre o caixa e o que foi somado no app. */
export function checkoutVsApp(checkoutCents: number, appCents: number): string {
  const diff = checkoutCents - appCents;
  if (diff === 0) return 'Bateu com a soma do app.';
  return `O caixa deu ${formatBRL(Math.abs(diff))} a ${diff > 0 ? 'mais' : 'menos'} que a soma do app.`;
}
