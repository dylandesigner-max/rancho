# Supabase: contas (fase A) e compras na nuvem (fase B)

O app já está pronto para usar o Supabase. **Enquanto as chaves não forem configuradas, ele continua no modo simulado de antes** (qualquer e-mail entra), então nada quebra no site publicado.

## O que entra nesta fase

| Parte | Onde fica no Supabase |
|---|---|
| Entrar, criar conta (sem confirmação de e-mail), sair | Authentication |
| Esqueci a senha → e-mail com link → tela **05b · Nova senha** | Authentication (e-mail de recuperação) |
| Nome do perfil | Tabela `profiles` |
| Foto de perfil | Storage, bucket **privado** `avatars` (`<id da conta>/avatar.jpg`) |
| Excluir conta (tela 16) | Função `delete_account()` |

A **fase B** (etapa 1 da V2) guarda as compras na conta: veja a seção [Fase B](#fase-b-compras-na-nuvem) no fim.

**Segurança:** cada pessoa só lê e altera o próprio perfil e a própria foto. Isso é garantido pelas regras do banco (RLS) no arquivo `supabase/migrations/20261016000000_contas.sql`, não pelo app.

---

## Passo a passo (uma vez)

### 1. Criar o projeto
1. Entre em [supabase.com](https://supabase.com) e crie uma conta (pode ser com o GitHub).
2. **New project**: nome `rancho`, região **South America (São Paulo)**, plano Free.
3. Guarde a senha do banco num lugar seguro (o app não usa, mas o Supabase pede).

### 2. Criar as tabelas e regras
1. No menu lateral, abra **SQL Editor** → **New query**.
2. Cole o conteúdo inteiro de `supabase/migrations/20261016000000_contas.sql` e clique em **Run**.
3. Deve aparecer "Success". Em **Table Editor** surge a tabela `profiles`; em **Storage**, o bucket `avatars`.

### 3. Configurar o login
Em **Authentication**:
1. **Sign In / Providers → Email**: desligue **Confirm email** (decisão de 16/10) e ponha **Minimum password length = 8** (igual ao app).
2. **URL Configuration**:
   - **Site URL**: `https://rancho.dylan-dsgner.workers.dev`
   - **Redirect URLs** (adicione as duas): `https://rancho.dylan-dsgner.workers.dev/**` e `http://localhost:8081/**`
3. *(Opcional)* **Emails → Reset password**: troque o texto para português, por exemplo:
   - Assunto: `Crie uma nova senha no Rancho`
   - Corpo: `<p>Recebemos um pedido para trocar a senha da sua conta Rancho.</p><p><a href="{{ .ConfirmationURL }}">Criar nova senha</a></p><p>Se não foi você, ignore este e-mail.</p>`

> O e-mail gratuito do Supabase manda **poucos e-mails por hora**. Para testar "Esqueci a senha" várias vezes seguidas, espere um pouco entre os testes. Para uso real, dá para ligar um serviço de e-mail próprio depois (Authentication → Emails → SMTP).

### 4. Pegar as chaves do app
Em **Project Settings → API Keys** (ou **Data API**), copie:
- **Project URL** (ex.: `https://abcd1234.supabase.co`). **Sem** `/rest/v1/` no fim: o endereço que aparece em "Data API" tem esse pedaço a mais e, nas versões antigas do app, fazia o cadastro voltar 404 (o app atual corta esse final sozinho).
- **Publishable key** (começa com `sb_publishable_`)

> Use **só** a publishable key no app. A **secret key** (ou `service_role`) dá acesso total ao banco e **nunca** pode ir para o app nem para o GitHub.

### 5. Ligar no site publicado (Cloudflare)
1. Painel da Cloudflare → **Workers & Pages** → projeto **rancho** → **Settings** → **Build** → **Variables and secrets** (variáveis de *build*).
2. Adicione:
   - `EXPO_PUBLIC_SUPABASE_URL` = Project URL
   - `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = Publishable key
3. Rode um novo deploy (**Deployments → Retry deployment**, ou o próximo merge na `main`).

As variáveis `EXPO_PUBLIC_` entram no código na hora do build: depois de trocar, é preciso um build novo.

### 6. *(Opcional)* No computador
Copie `.env.example` para `.env.local` e preencha as duas chaves. O `.env.local` não vai para o GitHub.

### 7. *(Opcional)* Deixar o Claude testar contra o projeto
O ambiente na nuvem do Claude bloqueia o Supabase por padrão. Para liberar: nas configurações do ambiente, **Network access → Allowed domains**, adicione `*.supabase.co` (veja [a documentação](https://code.claude.com/docs/en/cloud-environments#network-access)).

---

## Depois de ligar: o que muda para quem já usa

- Na primeira abertura com as chaves, o app pede login de novo (as contas simuladas não existem no Supabase). **Crie a conta em "Criar conta"**; a compra em andamento continua no aparelho.
- A foto de perfil antiga também fica só no aparelho até ser escolhida de novo (aí ela sobe para o Storage).

## Como testar no iPhone
1. **Criar conta** com um e-mail seu → deve cair direto no Início. (Todos os passos abaixo passaram no iPhone em 16/10.)
2. **Meu perfil → Editar nome** e **Foto de perfil** → depois confira no Supabase: **Table Editor → profiles** e **Storage → avatars**.
3. **Sair** e **Entrar** de novo → nome e foto voltam.
4. **Esqueci a senha** → abra o link do e-mail **no iPhone** → tela "Criar nova senha" → salvar → Início. Use sempre o link do **último** pedido: cada pedido novo invalida o anterior ("Este link expirou").
5. **Excluir conta** → a linha some de `profiles` e a conta some de **Authentication → Users**.

## Limitações conhecidas
- **App nativo (Expo Go):** o link de "Esqueci a senha" abre a versão web. O PWA é o alvo desta fase.
- **Sem internet:** entrar e criar conta precisam de conexão. Nome e foto alterados sem internet ficam marcados e sobem quando o app abrir com conexão. Excluir conta precisa de internet.

---

## Fase B: compras na nuvem

As compras e seus itens passam a ficar na conta: abrem em qualquer aparelho e não se perdem ao apagar o app.

| Parte | Onde fica no Supabase |
|---|---|
| Compras (nome, orçamento, situação, agenda, valor do caixa) | Tabela `purchases` |
| Itens (nome, categoria, quantidade, preço, no carrinho) | Tabela `purchase_items` |

**Segurança:** cada pessoa só lê e altera as próprias compras e os itens delas (RLS em `supabase/migrations/20261203000000_compras.sql`). Excluir a conta apaga as compras junto.

### Como funciona no app
- O app mostra e altera sempre o que está no aparelho; nada espera a rede (no mercado sem sinal, tudo funciona).
- Cada mudança fica marcada e sobe uns segundos depois, quando o app volta para a tela ou quando a internet volta (`src/lib/sync.ts`).
- Na mesma sincronização, o app baixa as compras da conta: o que ainda não subiu vale o do aparelho; o resto vale o da nuvem (mudanças feitas em outro aparelho).
- **A compra que já estava no aparelho sobe sozinha** para a primeira conta que entrar.
- **Sair:** o app tenta subir o que falta (até 4 s) e limpa as compras do aparelho; ao entrar de novo, elas voltam da nuvem. Se algo não subiu (sem internet), elas ficam no aparelho até essa conta entrar de novo. Outra conta que entre no mesmo aparelho não vê nem herda essas compras.
- Sem a tabela criada no Supabase, nada quebra: as mudanças ficam marcadas no aparelho até a migração ser rodada.

### Passo a passo (uma vez)
1. Supabase → **SQL Editor** → **New query**.
2. Cole o conteúdo inteiro de `supabase/migrations/20261203000000_compras.sql` e clique em **Run**. Deve aparecer "Success".
3. Em **Table Editor** surgem `purchases` e `purchase_items`.

Não precisa mexer em chaves nem na Cloudflare.

### Como testar no iPhone
1. Abra o app (já com a versão nova): a compra em andamento continua lá. Em **Table Editor → purchases** ela aparece com seus itens em `purchase_items`.
2. Adicione um item e ponha outro no carrinho: em alguns segundos a mudança aparece no Table Editor.
3. **Modo avião** no mercado: mexa na compra, saia do modo avião e volte para o app: tudo sobe.
4. Abra o app em outro aparelho (ou no computador) com a mesma conta: a compra aparece igual.
5. **Concluir compra**: o Início volta ao vazio e a compra fica em `purchases` com `status = done` (o histórico chega na etapa 2).

## Etapa 5: lembretes e dados pessoais

A migração `supabase/migrations/20261203120000_navegacao_e_agenda.sql` acrescenta colunas, sem tabela nova:

| Coluna | Para quê |
|---|---|
| `purchases.reminders` | Lembretes da compra agendada, em minutos antes (2880, 1440, 60, 30). O push chega na etapa 7. |
| `profiles.birthday` | Aniversário opcional, `dd/mm` (sem ano). |
| `profiles.phone` | Telefone opcional, só dígitos com DDD (10 ou 11). |

As regras de acesso (RLS) continuam as mesmas: cada pessoa só vê o próprio perfil e as próprias compras.

**Sem a migração, nada quebra:** o app só manda `reminders` quando a compra tem lembrete, e nome e foto sobem antes de aniversário e telefone. Até rodar, esses dados ficam só no aparelho e sobem depois.

### Passo a passo (uma vez)
1. Supabase → **SQL Editor** → **New query**.
2. Cole o conteúdo inteiro de `supabase/migrations/20261203120000_navegacao_e_agenda.sql` e clique em **Run**. Deve aparecer "Success".
3. Em **Table Editor → purchases** aparece a coluna `reminders`; em `profiles`, `birthday` e `phone`.

## Etapa 7: lembretes por push

A migração `supabase/migrations/20261204120000_lembretes.sql` cria duas tabelas e duas funções:

| Peça | Para quê |
|---|---|
| `push_subscriptions` | Aparelhos que aceitaram os lembretes (um por navegador/app instalado). Cada pessoa só lê e apaga os próprios. |
| `save_push_subscription(...)` | O app inscreve (ou atualiza) este aparelho na conta de quem entrou. |
| `reminder_deliveries` | Lembretes já enviados, para não repetir. Só o Worker mexe (RLS ligada, sem regras para o app). |
| `claim_due_reminders()` | Chamada pelo Worker da Cloudflare a cada minuto, com a chave secreta. O app não consegue chamar. |

Passo a passo completo (migração, chaves do push e segredos na Cloudflare) em [`docs/lembretes.md`](lembretes.md).

## Etapa 8: parceiros e compras compartilhadas

A migração `supabase/migrations/20261205120000_parceiros.sql` cria duas tabelas, as funções do app e o tempo real:

| Peça | Para quê |
|---|---|
| `partnerships` | Convites e parcerias (quem convidou, e-mail convidado, `pending` ou `accepted`). O app só lê; tudo muda pelas funções abaixo. |
| `invite_partner(email)` | Convida pelo e-mail. A resposta é sempre a mesma (não revela se a pessoa tem conta). Se ela já tinha convidado você, vira parceria na hora. Até 20 convites esperando. |
| `respond_partner_invite`, `remove_partnership` | Aceitar/recusar; remover parceiro ou cancelar convite (remover também tira cada um das compras do outro). |
| `purchase_members` | Quem foi convidado para cada compra (`invited`) e quem aceitou (`accepted`). |
| `share_purchase(compra, pessoas)` | Só quem criou, em compra não concluída, e só para parceiros. Marcados recebem convite; desmarcados saem. |
| `respond_purchase_invite`, `leave_purchase` | Aceitar/recusar a compra; sair de uma compra de outra pessoa. |
| `list_partners()`, `list_purchase_people()` | Listas que o app mostra (parceiros, convites e as pessoas de cada compra, com nome e e-mail). |

Regras de acesso novas: quem **aceitou** a compra vê, edita os itens, põe no carrinho e conclui (`can_use_purchase`). **Só quem criou exclui**, e ninguém troca o dono (gatilho `purchases_keep_owner`). Convidado que ainda não aceitou não vê a compra. Os lembretes por push passam a chegar também para quem aceitou.

**Tempo real:** a migração inclui `purchases`, `purchase_items`, `purchase_members` e `partnerships` na publicação `supabase_realtime`. O app ouve as mudanças (já filtradas pelas regras de acesso) e sincroniza em segundos.

**Sem a migração, nada quebra:** a tela Parceiros mostra o estado vazio e os convites dão erro de conexão; compras continuam como antes.

### Passo a passo (uma vez)
1. Supabase → **SQL Editor** → **New query**.
2. Cole o conteúdo inteiro de `supabase/migrations/20261205120000_parceiros.sql` e clique em **Run**. Deve aparecer "Success".
3. Em **Table Editor** aparecem `partnerships` e `purchase_members`. Em **Database → Publications → supabase_realtime** aparecem as 4 tabelas.

### Como testar com duas contas
1. Celular A (sua conta) e celular B (ou aba anônima no computador) com outra conta.
2. A: **Perfil → Parceiros → Convidar parceiro**, e-mail da conta B.
3. B: abre o Início (ou Perfil → Parceiros) e toca em **Aceitar**. Em A, a pessoa aparece em "Seus parceiros".
4. A: segura uma compra não concluída → **Compartilhar com parceiros** → marca B → **Salvar**.
5. B: aceita o convite da compra no Início. O cartão mostra "Com <nome de A>".
6. Com os dois abertos, adicione um item ou ponha no carrinho em um: aparece no outro em segundos.
7. B segurando a compra vê **Sair da compra** (não Excluir). Sair tira a compra só de B.
