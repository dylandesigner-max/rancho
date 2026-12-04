// Worker do Rancho na Cloudflare.
//
// O site é só arquivos estáticos (dist/), servidos direto pela Cloudflare. Este Worker
// existe para as tarefas agendadas (wrangler.jsonc → triggers.crons):
//
// - A cada minuto: lembretes das compras agendadas por push (worker/reminders.js).
//   Precisa dos segredos SUPABASE_SECRET_KEY e VAPID_PRIVATE_KEY no painel da Cloudflare
//   (ver docs/lembretes.md). Sem eles, não faz nada.
// - Uma vez por dia: uma consulta pequena ao Supabase, para o projeto do plano gratuito
//   não ser pausado por falta de uso (com os lembretes ligados, já há uso a cada minuto).
//
// O endereço, a chave publicável e a chave pública do push vêm de worker/config.json,
// gerado no build (scripts/build-worker.mjs). A chave secreta nunca vai para o app.

import config from './config.json';
import { runReminders } from './reminders.js';

const EVERY_MINUTE = '* * * * *';

export default {
  // Pedidos que não acharam um arquivo caem aqui: devolve para os arquivos estáticos.
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(controller, env, ctx) {
    if (!config.url || !config.key) {
      console.log('Supabase não configurado: nada a fazer.');
      return;
    }

    if (controller.cron === EVERY_MINUTE) {
      if (!env.SUPABASE_SECRET_KEY || !env.VAPID_PRIVATE_KEY || !config.vapidPublicKey) return;
      ctx.waitUntil(
        runReminders({
          url: config.url,
          secretKey: env.SUPABASE_SECRET_KEY,
          vapid: { publicKey: config.vapidPublicKey, privateKey: env.VAPID_PRIVATE_KEY, subject: env.VAPID_SUBJECT },
        })
          .then((r) => {
            if (r.due) console.log(`Lembretes: ${r.sent} de ${r.due} enviados, ${r.removed} aparelhos removidos.`);
          })
          .catch((error) => console.log(`Lembretes: ${error}`)),
      );
      return;
    }

    ctx.waitUntil(
      fetch(`${config.url}/rest/v1/profiles?select=id&limit=1`, {
        headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
      }).then((res) => console.log(`Ping no Supabase: ${res.status}`)),
    );
  },
};
