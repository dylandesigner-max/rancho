// Worker do Rancho na Cloudflare.
//
// O site é só arquivos estáticos (dist/), servidos direto pela Cloudflare. Este Worker
// existe para uma tarefa agendada: uma vez por dia ele faz uma consulta pequena ao
// Supabase, para o projeto do plano gratuito não ser pausado por falta de uso.
//
// O endereço e a chave publicável vêm de worker/config.json, gerado no build
// (scripts/build-worker.mjs) a partir das variáveis EXPO_PUBLIC_SUPABASE_*.
// A chave publicável é a mesma que já vai no app; nunca use a secret/service_role aqui.

import config from './config.json';

export default {
  // Pedidos que não acharam um arquivo caem aqui: devolve para os arquivos estáticos.
  fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(_controller, _env, ctx) {
    if (!config.url || !config.key) {
      console.log('Supabase não configurado: nada a fazer.');
      return;
    }
    ctx.waitUntil(
      fetch(`${config.url}/rest/v1/profiles?select=id&limit=1`, {
        headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
      }).then((res) => console.log(`Ping no Supabase: ${res.status}`)),
    );
  },
};
