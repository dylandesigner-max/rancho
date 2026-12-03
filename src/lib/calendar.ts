import { MONTHS } from './dates';

// Calendário da Agenda (V2 · 5): semanas começando no domingo, como no Figma.

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export type CalendarCell = { ms: number; day: number; inMonth: boolean };

/** Semanas do mês (5 ou 6), com os dias do mês anterior e do seguinte para completar. */
export function monthGrid(year: number, month: number): CalendarCell[][] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < total; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    if (i % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push({ ms: d.getTime(), day: d.getDate(), inMonth: d.getMonth() === month });
  }
  return weeks;
}

/** Chave do dia (aaaammdd), para comparar e agrupar. */
export const dayKey = (ms: number) => {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};

/** Início do dia (00:00) em ms. */
export const startOfDay = (ms: number) => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** "Sábado, 5 de dezembro" */
export function longDayLabel(ms: number): string {
  const d = new Date(ms);
  return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

/** "Dezembro de 2026" */
export const monthLabel = (year: number, month: number) => {
  const m = MONTHS[month];
  return `${m[0].toUpperCase()}${m.slice(1)} de ${year}`;
};

/** "09:00" → minutos desde 00:00; inválido = null. */
export function parseTime(value: string): number | null {
  const m = /^(\d{1,2}):?(\d{2})$/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  return h <= 23 && min <= 59 ? h * 60 + min : null;
}

/** Máscara do horário: só dígitos, "0930" → "09:30". */
export function maskTime(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length <= 2 ? digits : `${digits.slice(0, 2)}:${digits.slice(2)}`;
}
