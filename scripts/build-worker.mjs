// Gera worker/config.json para o Worker da Cloudflare (worker/index.js).
// Uso: npm run build:web (roda depois do export).
//
// Lê EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY do ambiente
// (na Cloudflare, as variáveis de build; aqui, .env.local ou .env, se existirem).
// Sem elas, grava valores vazios e o ping diário não faz nada.

import { existsSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

for (const file of ['.env.local', '.env']) {
  const path = resolve(root, file);
  if (existsSync(path)) process.loadEnvFile(path);
}

const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
const key = (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

writeFileSync(resolve(root, 'worker/config.json'), `${JSON.stringify({ url, key }, null, 2)}\n`);
console.log(url && key ? 'worker/config.json: Supabase configurado.' : 'worker/config.json: sem Supabase (ping desligado).');
