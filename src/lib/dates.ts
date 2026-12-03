// Datas em português do Brasil, montadas à mão: o Intl do Hermes (app nativo) não é
// completo e o texto precisa ser igual em todas as plataformas.

export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS_SHORT = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];
const WEEKDAYS_SHORT = ['Dom.', 'Seg.', 'Ter.', 'Qua.', 'Qui.', 'Sex.', 'Sáb.'];

/** "28 de nov." */
export function shortDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getDate()} de ${MONTHS_SHORT[d.getMonth()]}`;
}

/** "Sáb., 6 de dez., 9h" (ou "9h30"). */
export function scheduleLabel(ms: number): string {
  const d = new Date(ms);
  const minutes = d.getMinutes();
  const time = `${d.getHours()}h${minutes ? String(minutes).padStart(2, '0') : ''}`;
  return `${WEEKDAYS_SHORT[d.getDay()]}, ${shortDate(ms)}, ${time}`;
}

/** "Dezembro de 2026" */
export function monthTitle(ms: number): string {
  const d = new Date(ms);
  const month = MONTHS[d.getMonth()];
  return `${month[0].toUpperCase()}${month.slice(1)} de ${d.getFullYear()}`;
}

/** Chave para agrupar por mês (ano × 12 + mês). */
export const monthKey = (ms: number) => {
  const d = new Date(ms);
  return d.getFullYear() * 12 + d.getMonth();
};

/** "Rancho de dezembro": nome sugerido para a compra nova. */
export const suggestedPurchaseName = () => `Rancho de ${MONTHS[new Date().getMonth()]}`;
