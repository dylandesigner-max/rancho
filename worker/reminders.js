// Lembretes das compras agendadas (etapa 7). O Worker roda isto a cada minuto.
//
// claim_due_reminders() (supabase/migrations/20261204120000_lembretes.sql) devolve os
// lembretes que venceram, já anotados como enviados, um por aparelho inscrito. Aqui
// montamos o texto no fuso do aparelho, ciframos e mandamos o push.

import { sendPush } from './web-push.js';

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

const WHEN = {
  2880: 'é depois de amanhã',
  1440: 'é amanhã',
  60: 'é daqui a 1 hora',
  30: 'é daqui a 30 min',
};

/** Centavos → "R$ 1.234,56". */
export function formatBRL(cents) {
  const reais = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `R$ ${reais},${String(cents % 100).padStart(2, '0')}`;
}

/** Data e hora locais de um instante num fuso (ex.: America/Sao_Paulo). */
function localParts(ms, timeZone) {
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(new Date(ms));
  } catch {
    return localParts(ms, 'America/Sao_Paulo');
  }
  const get = (type) => parts.find((p) => p.type === type)?.value ?? '';
  const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { date: `${get('year')}-${get('month')}-${get('day')}`, weekday, hour: Number(get('hour')), minute: Number(get('minute')) };
}

/** Título, texto e destino do aviso (Figma: V2 · 7 · Lembretes, notas). */
export function reminderMessage(row, now = Date.now()) {
  const at = Date.parse(row.scheduled_at);
  const when = localParts(at, row.time_zone);
  const today = localParts(now, row.time_zone);
  const day = when.date === today.date ? 'Hoje' : WEEKDAYS[when.weekday];
  const time = `${when.hour}h${when.minute ? String(when.minute).padStart(2, '0') : ''}`;
  return {
    title: `${row.name} ${WHEN[row.minutes] ?? 'está chegando'}`,
    body: `${day}, ${time} · orçamento de ${formatBRL(row.budget_cents)}. Toque para revisar a lista.`,
    url: `/compra?id=${row.purchase_id}`,
    tag: `lembrete-${row.purchase_id}`,
  };
}

/** Cabeçalhos do Supabase com a chave secreta (nova "sb_secret_..." ou service_role antiga). */
function supabaseHeaders(key) {
  return key.startsWith('sb_') ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` };
}

/**
 * Uma rodada: pega os lembretes vencidos e manda. Devolve quantos foram enviados.
 * `deps` deixa trocar o fetch e o envio nos testes.
 */
export async function runReminders({ url, secretKey, vapid }, deps = {}) {
  const fetchImpl = deps.fetch ?? fetch;
  const push = deps.sendPush ?? sendPush;
  const headers = { ...supabaseHeaders(secretKey), 'Content-Type': 'application/json' };

  const res = await fetchImpl(`${url}/rest/v1/rpc/claim_due_reminders`, { method: 'POST', headers, body: '{}' });
  if (!res.ok) throw new Error(`claim_due_reminders: ${res.status} ${await res.text()}`);
  const rows = await res.json();

  let sent = 0;
  const gone = new Set();
  await Promise.all(
    rows.map(async (row) => {
      const message = reminderMessage(row);
      // Depois da hora da compra o aviso não serve mais: o serviço de push descarta.
      const ttl = Math.max(60, Math.min(row.minutes * 60, 86400));
      try {
        const status = await push(row, JSON.stringify(message), vapid, { ttl, fetchImpl });
        if (status === 404 || status === 410) gone.add(row.endpoint);
        else if (status >= 200 && status < 300) sent += 1;
        else console.log(`Push recusado (${status}) para ${new URL(row.endpoint).host}`);
      } catch (error) {
        console.log(`Push falhou: ${error}`);
      }
    }),
  );

  // Aparelho que não existe mais (app apagado, permissão retirada): sai da lista.
  for (const endpoint of gone) {
    await fetchImpl(`${url}/rest/v1/push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`, {
      method: 'DELETE',
      headers,
    }).catch(() => {});
  }
  return { due: rows.length, sent, removed: gone.size };
}
