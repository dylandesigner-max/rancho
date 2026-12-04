# Lembretes por push (etapa 7 da V2)

Quem agenda uma compra escolhe os lembretes (2 dias, 1 dia, 1 hora ou 30 min antes). A partir desta etapa eles chegam como **aviso no celular**, mesmo com o app fechado.

## Como funciona

```
App (PWA)  ── inscreve o aparelho ──▶  Supabase (push_subscriptions)
                                              ▲
Worker da Cloudflare (todo minuto) ── claim_due_reminders() ──┘
        │
        └── aviso cifrado ──▶ serviço de push (Apple, Google, Mozilla) ──▶ aparelho
```

1. **Pedir a permissão:** depois da primeira compra agendada com lembrete, a Agenda mostra a folha "Quer receber os lembretes?". Também dá para ligar e desligar em **Perfil → Lembretes**. A folha aparece uma vez por aparelho.
2. **iPhone:** o Safari só entrega avisos com o Rancho **instalado na Tela de Início** (iOS 16.4 ou mais novo). Sem isso, a folha e a tela de Lembretes mostram "Como instalar", que abre o convite de instalação.
3. **Inscrição:** com a permissão dada, o aparelho se inscreve no serviço de push do navegador e a inscrição vai para a tabela `push_subscriptions` (função `save_push_subscription`). Sair da conta ou excluí-la apaga a inscrição deste aparelho.
4. **Envio:** a cada minuto o Worker (`worker/index.js` → `worker/reminders.js`) chama `claim_due_reminders()` com a chave secreta. A função devolve os lembretes que venceram e os anota em `reminder_deliveries`, para não repetir. O Worker escreve o texto ("Rancho de dezembro é amanhã · Sábado, 9h · orçamento de R$ 900,00"), cifra e manda (`worker/web-push.js`, sem biblioteca).
5. **Tocar no aviso** abre a compra (`/compra?id=…`), no app já aberto ou num novo (`sw.js`, gerado por `scripts/build-pwa.mjs`).

Regras do envio:
- Só compras ainda **agendadas e no futuro**. Começou, concluiu ou excluiu antes = sem aviso.
- Remarcar a compra libera os lembretes de novo (no horário novo).
- Se o Worker ficar parado mais de 15 min, o aviso atrasado não sai.
- Aparelho que não existe mais (app apagado, permissão retirada) sai da lista na primeira tentativa.

**Sem a configuração abaixo, nada quebra:** o app funciona em modo simulado (ligar só pede a permissão e guarda a escolha no aparelho) e o Worker não faz nada a cada minuto.

## Passo a passo (uma vez)

### 1. Rodar a migração
1. Supabase → **SQL Editor** → **New query**.
2. Cole o conteúdo inteiro de `supabase/migrations/20261204120000_lembretes.sql` e clique em **Run**. Deve aparecer "Success".
3. Em **Table Editor** aparecem `push_subscriptions` e `reminder_deliveries`.

### 2. Gerar as chaves do push (VAPID)
No computador, numa pasta qualquer:

```bash
npx web-push generate-vapid-keys
```

Saem duas chaves: **Public Key** e **Private Key**. Guarde as duas (a privada é segredo: não vai para o repositório nem para o app).

### 3. Pegar a chave secreta do Supabase
Supabase → **Project Settings** → **API Keys** → **Secret keys** → crie ou copie uma (`sb_secret_…`). Se o projeto só tiver as chaves antigas, serve a `service_role`.

> Essa chave ignora as regras de acesso do banco. Ela fica **só** no Worker da Cloudflare, como segredo. Nunca no app nem em variável `EXPO_PUBLIC_`.

### 4. Colocar tudo na Cloudflare
Painel da Cloudflare → **Workers & Pages** → projeto **rancho** → **Settings**:

1. **Build → Variables and secrets** (variáveis de *build*, como as do Supabase):
   - `EXPO_PUBLIC_VAPID_PUBLIC_KEY` = Public Key do passo 2
2. **Variables and Secrets** (as do Worker, fora do Build) → **Add** → tipo **Secret**:
   - `VAPID_PRIVATE_KEY` = Private Key do passo 2
   - `SUPABASE_SECRET_KEY` = chave secreta do passo 3
3. Rode um novo deploy (**Deployments → Retry deployment**, ou o próximo merge na `main`).

O `VAPID_SUBJECT` (endereço do site, para o serviço de push saber quem manda) já está no `wrangler.jsonc`. Os segredos não são apagados pelos deploys.

### 5. Testar no iPhone
1. Abra o Rancho **pela Tela de Início** (se já estava instalado, abra e toque em "Atualizar" quando aparecer).
2. Agende uma compra para daqui a uns 35 minutos com o lembrete **30 min**. Na folha "Quer receber os lembretes?", toque em **Ativar lembretes** e permita.
3. Em **Perfil → Lembretes** deve aparecer "Ativados neste aparelho".
4. No Supabase, a tabela `push_subscriptions` ganha uma linha.
5. Feche o app. Uns 5 minutos depois do agendamento chega o aviso "… é daqui a 30 min". Tocar abre a compra.
6. Nos **Logs** do Worker na Cloudflare aparece "Lembretes: 1 de 1 enviados".

## Limitações conhecidas

- **Só no PWA.** O app nativo (Expo Go) não recebe push nesta etapa; a linha Lembretes não aparece no Perfil.
- **iPhone só com o app instalado** (iOS 16.4+). No Safari comum não há push.
- **Permissão negada** só volta pelos ajustes do aparelho (a tela de Lembretes explica o caminho).
- **Um aparelho avisa uma conta só:** se outra pessoa entrar no mesmo aparelho, os avisos passam a ser dela.
- **Compra compartilhada** (etapa 8): recebem quem criou e quem aceitou o convite da compra (com a migração de parceiros rodada).
- **Atraso de até 1 minuto** (o Worker roda a cada minuto) mais o tempo do serviço de push.
