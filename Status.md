# Status do Rancho

> **Leia este arquivo no início de toda sessão e atualize no fim.** Ele é a memória do projeto: o que existe no Figma e no código, o que foi decidido e o que vem a seguir. Assim uma sessão nova (local ou na nuvem) continua de onde a anterior parou sem refazer descobertas.
>
> **Última atualização:** 5/12/2026 · **V2, etapa 8 no código:** parceiros (convite por e-mail, tela Perfil → Parceiros, compartilhar compra, convites no Início, tempo real). Falta rodar a migração `20261205120000_parceiros.sql` (ver [`docs/supabase.md`](docs/supabase.md)). Etapas 0 a 7 no ar.

---

## 1. Visão rápida

| | |
|---|---|
| **Produto** | App de compra do mês: planejar a lista, controlar gastos na hora e aprender com o histórico. Brief completo em [`docs/product-brief.md`](docs/product-brief.md). |
| **Quem** | Projeto de portfólio de Product Design (designer = dono do produto). Comunicação em pt-BR. |
| **Repositório** | [github.com/dylandesigner-max/rancho](https://github.com/dylandesigner-max/rancho) (público) |
| **App (PWA)** | [rancho.dylan-dsgner.workers.dev](https://rancho.dylan-dsgner.workers.dev) · Cloudflare Workers, publica sozinho a cada merge na `main` |
| **Figma** | [Rancho](https://www.figma.com/design/imkUw2bVyRrBlHJt9v9Wsp/Rancho) · fileKey `imkUw2bVyRrBlHJt9v9Wsp` |
| **Design system** | **Onda** (no Figma: página Design System; no código: `src/theme/onda` + `src/components/onda`) |
| **Stack** | Expo SDK 57 · React Native 0.86 · Expo Router · TypeScript · Reanimated · react-native-svg · Lucide |
| **Plano de telas** | [`docs/plano-de-telas.md`](docs/plano-de-telas.md) (v2, aprovado) |

## 2. Processo de trabalho (regras)

1. **Figma primeiro.** Cada tela é desenhada no Figma, revisada pelo designer e **só depois de aprovada** vai para o código.
   - **Autonomia (16/10):** o Claude monta componentes e telas no Figma sem pedir licença; o designer avalia direto no Figma. Só decisões importantes de produto vêm como enquete.
2. **Componentes sob demanda.** O Onda cresce com as telas: componente novo só quando uma tela pede.
3. **O designer ajusta direto no Figma** (ex.: medidas de componentes). Ao sincronizar, ler os valores reais do Figma, conferir variantes irmãs e propagar para variantes, tokens e código.
4. **Tokens do código espelham o Figma.** Nunca editar `src/theme/onda/tokens.ts` à mão.
5. **Cada entrega no código vai por branch + PR.** Merge para `main` só com aprovação do designer.
6. **Antes de declarar pronto:** `npx tsc --noEmit`, `npx expo lint` e, quando houver tela nova, `npx expo export --platform android` + teste no navegador (390×844).

## 3. Telas: estado

Seções na página **Prototype** do Figma, cada uma com linha Light e Dark (frames 390×844).

| # | Tela | Figma (seção) | Aprovada | Código |
|---|------|---------------|----------|--------|
| 1 | Splash (nativa + animação da onda) | `01 · Splash` (30:33) | ✅ | ✅ `src/components/splash/animated-splash.tsx` + splash nativa no `app.json` |
| 2 | Boas-vindas | `02 · Boas-vindas` (37:74) | ✅ | ✅ `src/app/(auth)/index.tsx` |
| 3 | Entrar com e-mail | `03 · Entrar com e-mail` (47:132) | ✅ | ✅ `src/app/(auth)/entrar.tsx` |
| 4 | Criar conta | `04 · Criar conta` (55:296) | ✅ | ✅ `src/app/(auth)/criar-conta.tsx` |
| 5 | Esqueci a senha | `05 · Esqueci a senha` (63:531) | ✅ | ✅ `src/app/(auth)/esqueci-a-senha.tsx` |
| 5b | Nova senha (link do e-mail) | `05b · Nova senha` (144:3042) | ✅ | ✅ `src/app/(auth)/nova-senha.tsx` |
| — | PWA · Aviso de atualização | `PWA · Aviso de atualização` (147:3118) | ✅ | ✅ `UpdateBanner` + `src/lib/pwa.web.ts` |
| — | PWA · Instalar o app (modal; iPhone e Android) | `PWA · Instalar o app` (191:3430) | ✅ | ✅ `src/components/pwa/install-invite.tsx` + `src/lib/pwa.web.ts` |
| 6 | Início (vazio) | `06 · Início` (66:641) | ✅ | ✅ `src/app/(app)/inicio.tsx` |
| 7 | Nova compra (folha) | `07 · Nova compra` (75:680) | ✅ | ✅ `src/components/compra/nova-compra-sheet.tsx` |
| 8 | Compra: lista vazia | `08 · Compra` (82:876) | ✅ | ✅ `src/app/(app)/compra.tsx` |
| 9 | Adicionar item (folha) | `09 · Adicionar item` (93:888) | ✅ | ✅ `src/components/compra/adicionar-item-sheet.tsx` |
| 10 | Compra em andamento | `10 · Compra em andamento` (116:1239) | ✅ | ↪️ substituída pela 10 da V2 |
| 11 | Colocar no carrinho (folha) | `11 · Colocar no carrinho` (121:1540) | ✅ | ✅ `src/components/compra/colocar-no-carrinho-sheet.tsx` |
| 12 | Alertas de orçamento | `12 · Alertas de orçamento` (125:2096) | ✅ | ✅ `BudgetSummary` + prévia da folha 11 |
| 13 | Concluir compra (folha; deixou de ser opcional) | `13 · Concluir compra` (129:2614) | ✅ | ✅ `src/components/compra/concluir-compra-sheet.tsx` |
| 14 | Meu perfil | `14 · Meu perfil` (132:2754) | ✅ | ↪️ virou a aba Perfil (menu) da V2 · 5 |
| 14b | Foto de perfil (escolher, trocar, remover, ajustar) | `14b · Foto de perfil` (137:2892) | ✅ | ✅ `foto-de-perfil.tsx` + `ajustar-foto.tsx` |
| 14c | Aparência (Automático, Claro, Escuro) | `14c · Aparência` (140:3098) | ✅ | ✅ `src/app/(app)/aparencia.tsx` |
| 15 | Editar perfil | `15 · Editar perfil` (132:2900) | ✅ | ↪️ substituída por Dados pessoais (V2 · 5) |
| 16 | Excluir conta | `16 · Excluir conta` (132:3060) | ✅ | ✅ `src/app/(app)/excluir-conta.tsx` |
| 06b | Início com compra em andamento | `06b · Início com compra em andamento` (128:2530) | ✅ | ↪️ substituída pela 06 da V2 |
| 06 (V2) | Início com compras (lista, segurar, excluir, usar como modelo) | `V2 · 06 · Início com compras` (196:3578) | ✅ | ✅ `inicio.tsx` + `src/components/compra/opcoes-da-compra.tsx` e `cartao-da-compra.tsx` |
| 17 | Histórico (por mês) | `V2 · 17 · Histórico` (197:3840) | ✅ | ✅ `src/app/(app)/(tabs)/historico.tsx` (⚠️ histórico vazio provisório) |
| 18 | Compra finalizada (resumo, só leitura) | `V2 · 18 · Compra finalizada` (197:3998) | ✅ | ↪️ substituída pelo Fechamento |
| 18 (Fechamento) | Fechamento: Gauge, valores (Caixa, Orçamento, Somado no app) e a lista | `V2 · 18 · Fechamento` (216:6208) | ✅ | ✅ `src/app/(app)/compra-finalizada.tsx` + `src/lib/closing.ts` (⚠️ compra antiga sem valor do caixa: texto provisório) |
| 13 (V2) | Concluir compra com o valor do caixa | `V2 · 13 · Concluir compra` (215:5932) | ✅ | ✅ `src/components/compra/concluir-compra-sheet.tsx` |
| 07 (V2) | Nova compra com modo (montar antes / listar enquanto compra) | `V2 · 07 · Nova compra` (209:6485) | ✅ | ✅ `nova-compra-sheet.tsx` (lembra o último modo) |
| 19 | Montagem (sugestões por categoria, lista agrupada, editar/remover) | `V2 · 19 · Montagem` (205:4012) | ✅ | ✅ `src/components/compra/montagem.tsx` + `adicionar-item-sheet.tsx` (adicionar e editar) e `categorias.tsx` (⚠️ lista vazia e "sem sugestões" provisórios) |
| 10 (V2) | No mercado (pendentes por categoria, arrastar, Concluir no fim do carrinho) | `V2 · 10 · No mercado` (205:5082) | ✅ | ✅ `src/components/compra/no-mercado.tsx` + `linha-arrastavel.tsx`; `compra.tsx` escolhe Montagem ou No mercado pela situação (⚠️ estado vazio das abas provisório) |
| 5 (V2) | Navegação: barra de abas Compras · Agenda · Histórico · Perfil | `V2 · 5 · Navegação` (221:6440) | ✅ | ✅ `src/app/(app)/(tabs)/_layout.tsx` (Início sem avatar; Histórico e Perfil viram abas com título grande) |
| 5 (V2) | Agenda: calendário mensal (setas passam os meses; ponto laranja = compra agendada) | `V2 · 5 · Navegação` → Agenda (225:7076, 225:7536) | ✅ | ✅ `src/app/(app)/(tabs)/agenda.tsx` + `src/components/agenda/calendario.tsx` (⚠️ dica antes de tocar num dia provisória) |
| 5 (V2) | Agendar compra (folha: dia, nome, orçamento, horário, lembretes) | `V2 · 5 · Navegação` → Agendar compra (225:7274, 225:7734) | ✅ | ✅ `src/components/agenda/agendar-compra-sheet.tsx` |
| 5 (V2) | Perfil (menu: Dados pessoais, Parceiros, Forma de entrada, Aparência…) | `V2 · 5 · Navegação` | ✅ | ✅ `src/app/(app)/(tabs)/perfil.tsx` (⚠️ Termos/Privacidade "Em breve") |
| 5 (V2) | Dados pessoais (foto, nome, e-mail só leitura, aniversário e telefone opcionais) | `V2 · 5 · Navegação` | ✅ | ✅ `src/app/(app)/dados-pessoais.tsx` |
| 6 (V2) | Dashboard por categoria (bloco do Fechamento; com e sem compra anterior) | `V2 · 6 · Dashboard por categoria` (231:7672) | ✅ | ✅ `src/components/compra/por-categoria.tsx` + `src/lib/category-spend.ts` |
| 7 (V2) | Ativar lembretes (folha depois de agendar; "Instalar o app" no iPhone pelo Safari) | `V2 · 7 · Lembretes` (235:7979) | ✅ | ✅ `src/components/lembretes/ativar-lembretes-sheet.tsx` (aberta pela Agenda) |
| 7 (V2) | Lembretes (Perfil → Lembretes: Ativados, Desativados, Bloqueados, Instalar o app) | `V2 · 7 · Lembretes` (235:7979) | ✅ | ✅ `src/app/(app)/lembretes.tsx` + `src/lib/push.web.ts` (⚠️ navegador sem push: texto provisório) |
| 8 (V2) | Parceiros (Perfil → Parceiros: vazio, convites recebidos, seus parceiros, convites enviados; convidar e remover) | `V2 · 8 · Parceiros` (241:8874) | ✅ | ✅ `src/app/(app)/parceiros.tsx` + `src/components/parceiros/` + `src/lib/partners.ts` |
| 8 (V2) | Compartilhar compra (folha com os parceiros; "Com Ana" no cartão; convites no Início) | `V2 · 8 · Parceiros` (241:8874) | ✅ | ✅ `compartilhar-compra-sheet.tsx`, `convites-recebidos.tsx`, `opcoes-da-compra.tsx` (⚠️ confirmação "Sair da compra" provisória) |

**Lacunas conhecidas (não estão no plano v2, a desenhar):**
- ~~Início com compra em andamento~~ → desenhado como 06b (16/10).
- **Estado vazio de cada aba** da tela 10 (ex.: "Tudo no carrinho!").
- **Editar nome/orçamento da compra** depois de criada.
- **Depois de adicionar item:** a folha fecha (padrão atual). Alternativa em aberto: continuar aberta para o próximo item.

As seções originais do designer na página Prototype ("Splash", "Login e Cadastro", "Fluxo Principal", "Meu perfil") são explorações dele: **não apagar**.

## 4. Design system Onda

### 4.1 Foundations (Figma → variáveis locais)

| Coleção | Conteúdo |
|---|---|
| **Primitives** (60) | Escalas 50–950 de `green`, `orange`, `neutral` (creme → cacau), `amber`, `red`; `base/white`; transparências `green/400-a40`, `green/300-a40`, `neutral/950-a50`, `neutral/950-a70`. Cores da marca fixas nos degraus (marcadas com ● na amostra). |
| **Color** (61, modos Light/Dark) | Semânticas `bg/*`, `text/*`, `icon/*`, `border/*`, sempre apontando para primitivas. Inclui `bg/overlay`, `border/brand-subtle` e `icon/accent`. **`category/<categoria>/bg` e `/icon`** (3/12): fundo pastel e ícone vibrante por categoria (Light 100/600, Dark 900/300), com primitivas novas `blue`, `purple`, `teal`, `pink` (100, 300, 600, 900). |
| **Spacing** | `space/none, 3xs(2), 2xs(4), xs(8), sm(12), md(16), lg(20), xl(24), 2xl(32), 3xl(40), 4xl(48), 5xl(64)` |
| **Radius** | `radius/none, xs(4), sm(8), md(12), lg(16), xl(24), full(9999)` |
| **Typography** | Família (Lilita One / Nunito Sans), peso, tamanho e altura de linha. 15 text styles: Display L/M, Heading L/M/S, Body L/M/S, Label L/M/S, Caption, Amount L/M/S. |

Amostra visual: página **Design System** → frame **"Onda · Foundations"** (24:49).

### 4.2 Componentes (Figma: "Onda · Componentes", 30:31 · código: `src/components/onda/`)

| Componente | Figma | Notas |
|---|---|---|
| Logo (Full, Mark) | 30:32 | Vetores do Branding; cores = `bg/brand`, `bg/canvas`, `text/primary`. |
| Button (Primary: Default, Pressed, Disabled, Loading) | 35:11 | Altura 60, face 52 + borda 3D de 8 px (`bg/brand-pressed`). Pressionado afunda 8. |
| SocialButton (Apple, Google) | 35:23 | Textos oficiais pt-BR. Apple só no iOS; no app final usar botão nativo. |
| Ícones (Lucide, 24, traço 2) | vários | arrow-left, eye, eye-off, circle-alert, loader-circle, check, mail-check, shopping-basket, clipboard-list, x, minus, plus, chevron-right, camera, refresh-cw, bell, bell-off (etapa 7), users (etapa 8, 241:123). No código: import por arquivo (`lucide-react-native/icons/<nome>`). |
| IconButton | 46:25 | Área de toque 44. |
| TextField (Default, Focus, Filled, Error) | 46:69 | Campo 52, borda 1 (2 em foco/erro). |
| Checkbox (false, true) | 54:16 | Linha inteira tocável. |
| Avatar (Size: Small, Large · Content: Initial, Photo) | 136:62 | Small: círculo 40 / toque 44. Large: 120, com selo de câmera opcional. Photo: foto em círculo com contorno `border/default`. (A variante Small/Initial manteve o id 65:15.) |
| EmptyState | 65:18 | Círculo 96 `bg/brand-subtle` + contorno 2 `border/brand-subtle`. |
| SheetHeader / BottomSheet | 74:20 | Alça, título, fechar; folha `bg/surface` com cantos `radius/xl` sobre `bg/overlay`. Sobe com o teclado (na web, pelo `visualViewport`); arrastar a alça para baixo fecha (passou da metade ou gesto rápido). |
| AmountField (Default, Focus, Filled) | 74:51 | Mesmas medidas do TextField; "R$" fixo; digitação a partir dos centavos. |
| TopBar | 82:24 | Voltar + título opcional (Heading/Medium). |
| ProgressBar | 82:51 | Trilho `bg/subtle`, preenchimento **`bg/accent` (laranja)**. |
| BudgetSummary (Normal, Warning, Over) | 82:64 | Saldo em destaque (Amount/Large), barra, gasto/orçamento. Warning (≥ 80%): fundo `bg/warning-subtle`, barra `bg/warning`, aviso. Over: fundo `bg/danger-subtle`, "Acima do orçamento" + excedente em `text/danger`. Propriedade de texto Alerta. |
| QuantityStepper | 91:27 | − e + em `icon/accent` sobre `bg/accent-subtle`; mínimo 1. |
| Button · Danger | 130:53 | Contorno `border/danger`, texto `text/danger`, altura 52; ação destrutiva principal (excluir conta). |
| RadioItem (Selected true/false) | 139:50 | Opção de escolha única: rótulo, descrição opcional, rádio à direita (anel `border/brand` + ponto `bg/brand`). |
| UpdateBanner | 146:47 | Aviso fixo no rodapé do PWA ("Nova versão pronta · Atualizar", X para esconder). Fundo `bg/inverse`, ação em pílula `bg/brand`. |
| ListItem (Default, Danger) | 130:52 | Linha de menu (mín. 52): rótulo, valor opcional, chevron opcional; agrupada em cartão `bg/surface`. |
| Divider (Inset true/false) | 163:49 | Linha de 1 px em `border/default` entre itens de um cartão ou lista; `Inset=true` recua 16 dos lados. Substitui o contorno dos containers. |
| Button · Ghost | 120:29 | Só texto `text/brand`, altura 52; ação secundária (ex.: "Devolver para pendentes"). |
| Tab (Active, Inactive) | 115:30 | Aba com contador; ativa em `bg/surface` com contador `text/accent` sobre `bg/accent-subtle`. |
| Tabs | 115:31 | Trilha `bg/subtle` com duas Tab (Pendentes / No carrinho). |
| ItemRow (Pending, InCart) | 115:54 | Linha tocável (mín. 64): círculo vazio ou check `bg/brand`; nome, detalhe e valor (estimado em `text/secondary`; subtotal em `text/accent`). Sem `onPress`, só leitura (tela 18). |
| Badge (Scheduled, InProgress, Done) | 194:3584 | Selo da situação em pílula, Label/Small: Agendada (`bg/brand-subtle`), Em andamento (`bg/accent-subtle` + `text/accent`), Finalizada (`bg/subtle` + `text/secondary`). |
| ItemRow · Planning | 203:169 | Linha da Montagem, sem círculo. No mercado, o círculo do pendente é atalho para o carrinho (`onCheck`). |
| Chip (Default, Selected, Suggestion) | 203:184 | Pílula 36; Suggestion = "+" em `bg/brand-subtle` (sugestões da Montagem). Default/Selected = escolha liga/desliga (`variant`; na folha, Default em `bg/canvas` com `onSheet`), usado nos lembretes. |
| CategoryCard (Selected true/false) | 209:153 | Seletor de categoria, 136 de largura (2 e meio na tela): imagem 56 em `category/*/bg` com ícone 32 em `category/*/icon` e o nome embaixo. Selecionado: `bg/brand-subtle` + borda 2 `border/brand`. Faixa rola até a borda da tela. |
| Gauge (Tone: Brand, Warning, Danger) | 214:5950 | Medidor em meio círculo (240 × 120, espessura 18% do raio) com o percentual em Amount/Large e "de controle". Trilho `bg/subtle`; arco `bg/brand` (100%), `bg/warning` (80–99%) ou `bg/danger` (< 80%). No código, desenhado com `react-native-svg`. |
| PurchaseCard (Scheduled, InProgress, Done) | 194:3605 | Cartão da compra: nome (Heading/Small) + Badge, detalhe (Body/Small) e, em andamento, a ProgressBar do orçamento. Tocar abre; segurar abre as opções. |
| TabBarItem (Active true/false) | 220:102 | Aba da barra inferior: ícone 24 + rótulo Label/Small. Ativa: ícone `icon/brand` num quadrado 32 (`radius/sm`) em `bg/brand-subtle`, rótulo `text/brand`; inativa em `icon/secondary`/`text/secondary`. Ícones: shopping-basket, calendar-days, receipt-text, circle-user-round. |
| TabBar | 220:103 | Barra inferior `bg/surface` com contorno de 1 em cima (`border/default`), 4 TabBarItem; soma a área segura de baixo. Altura sem a área segura: 73 (`TAB_BAR_HEIGHT`, usada pelo UpdateBanner nas abas). |
| CalendarDay (Default, Today, Selected, Outside) | 224:122 | Dia do calendário, círculo 44. Hoje em `text/brand`; selecionado em `bg/brand`; fora do mês em `text/disabled`. Ponto 5 `bg/accent` quando há compra agendada. |
| CategoryRow (Trend: Up, Down, Neutral) | 230:226 | Linha do dashboard por categoria (mín. 64): imagem 40 (`radius/sm`) em `category/*/bg` com ícone em `category/*/icon`; nome (Label/Large) e "itens · %" (Body/Small); valor (Amount/Small) e comparação (Caption): Up = seta `icon/danger` + `text/danger` (gastou mais), Down = seta `icon/brand` + `text/success` (gastou menos), Neutral = `text/secondary`. Ícones novos arrow-up e arrow-down. |
| CategoryBar | 230:227 | Barra de 12 com uma fatia por categoria (`category/*/icon`), largura proporcional ao gasto, 2 de respiro, cantos `radius/full`; fatia mínima de 4. |
| PartnerRow (Trailing: Chevron, Selected, Unselected, Remove) | 241:166 | Linha de pessoa (mín. 64): Avatar Small, nome (Label/Large) e e-mail ou situação (Body/Small); à direita chevron, Checkbox (folha Compartilhar) ou X (convite enviado). |
| InviteCard | 241:167 | Cartão de convite recebido (`bg/surface`, contorno `border/brand-subtle`): avatar de quem convidou, título, detalhe e Recusar (Ghost) + Aceitar (Primary). Mostrado no topo do Início e em Parceiros. |

## 5. Código

### 5.1 Estrutura

```
src/app/(auth)/        telas 2–5 (index = Boas-vindas)
src/app/(app)/(tabs)/  abas: inicio (Compras), agenda, historico, perfil (menu); _layout = TabBar do Onda
src/app/(app)/         compra (8/10, ?id=), compra-finalizada (18, ?id=), dados-pessoais,
                       foto-de-perfil e ajustar-foto (14b), aparencia (14c), excluir-conta (16)
src/components/onda/   componentes do design system
src/components/auth/   AuthLayout, AuthHeader, TextLink
src/components/compra/ folhas Nova compra (e Usar como modelo), Adicionar item, Colocar no carrinho, Concluir compra;
                       CartaoDaCompra (lista do Início/Histórico) e usePurchaseOptions (segurar: opções e excluir)
src/components/perfil/ Grupo (título + cartão de linhas)
src/components/agenda/ Calendario e folha Agendar compra
src/components/navegacao/ CabecalhoDaAba (título grande das abas)
src/components/splash/ animação da Splash
src/lib/               auth (Supabase ou simulado), supabase, profile, store (salvo no aparelho),
                       sync (compras na nuvem), id (UUID), money, dates (datas em pt-BR), calendar (grade do mês, horário),
                       validation, notice, pwa,
                       session (sair → Boas-vindas), photo-draft (foto à espera do recorte)
src/theme/onda/        tokens gerados + fontes + useOnda()
design/tokens/         export das variáveis do Figma (onda.figma.json)
scripts/build-tokens.mjs  gera src/theme/onda/tokens.ts (npm run tokens)
scripts/build-pwa.mjs     gera dist/sw.js depois do export web (npm run build:web)
supabase/migrations/   SQL do banco (perfis, fotos, excluir conta)
public/                manifesto, ícones do PWA e _headers da Cloudflare (copiados para dist/)
src/app/+html.tsx      HTML da versão web (metas do iOS, manifesto)
```

### 5.2 Convenções

- **Dinheiro em centavos inteiros** (`src/lib/money.ts`). Conferido com o exemplo do brief: 347,82 + 12 × 5,99 = **419,70**; saldo de 900,00 = **480,30**.
- **Cores só por token** via `useOnda()` (modo do sistema). Nada de hex solto.
- **Nomes de token:** `bg/brand-pressed` → `color.bg.brandPressed`; `Amount/Large` → `text.amount.large`.
- **Sincronizar tokens:** reexportar as variáveis do Figma para `design/tokens/onda.figma.json` e rodar `npm run tokens`.
- **Nada de dados pessoais em parâmetros de rota** (na web viram URL).
- **Trechos sem design** ficam marcados com `// PROVISÓRIO`.
- **Aparência:** `useOnda()` usa a preferência salva (Automático/Claro/Escuro) antes do modo do aparelho; a barra de status e a cor do PWA acompanham (`applyThemeColor`).
- **Ajustar foto:** arrastar e pinçar com Gesture Handler + Reanimated; funciona com toque (testado com toque simulado no Chromium). Com mouse no computador o arrastar não ativa — não é o uso alvo.
- **Web:** campos usam `noWebFocusOutline` e `flexBasis: 0` (senão o navegador desenha contorno amarelo e estica o input). Animações dentro de `Modal` com o `Animated` do React Native (o Reanimated não anima entrada dentro de Modal na web).

### 5.3 Contas e dados

- **Compras na nuvem (Supabase, fase B):** `src/lib/store.ts` guarda a lista de compras no aparelho e marca o que mudou; `src/lib/sync.ts` sobe e baixa (tabelas `purchases` e `purchase_items`). Ids UUID criados no aparelho (`src/lib/id.ts`). A compra aberta no Início é `activePurchase` (a mais recente em montagem ou comprando).
- **Contas (Supabase, fase A):** `src/lib/auth.ts` usa o Supabase quando há `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no build (cliente em `src/lib/supabase.ts`; perfil e foto em `src/lib/profile.ts`; banco em `supabase/migrations/`). Passo a passo em [`docs/supabase.md`](docs/supabase.md). **Sem as chaves, cai no modo simulado:** qualquer e-mail entra; e-mails com "erro" simulam falha (ex.: `erro@rancho.app`).
- **Teste sem o Supabase real:** build com URL falsa + respostas simuladas no Playwright (o ambiente da nuvem bloqueia `*.supabase.co`). `npm run build:web` limpa o cache do bundler (`--clear`) para não levar chaves de um build anterior.
- **Dados:** `src/lib/store.ts` guarda usuário e compra **no aparelho** (AsyncStorage; na web, `localStorage`), chave `rancho/estado/v1`. Guarda também e-mail, foto (data URI JPEG 512 px) e aparência. Quem já entrou abre direto no Início. Sair limpa a conta mas mantém a compra e a aparência (a compra só existe no aparelho até a fase B); excluir apaga tudo. Nome e foto alterados sem internet ficam em `pendingProfile` e sobem depois.

## 6. Decisões (registro)

| Data | Decisão |
|---|---|
| 5/12 | **Etapa 8 (Figma aprovado e código): parceiros.** Parceria por **convite de e-mail** com resposta genérica; vira parceria quando a pessoa aceita (ou na hora, se ela também tinha convidado). **Qualquer compra não concluída** pode ser compartilhada, só com parceiros, e **a pessoa aceita antes** de ver. Quem aceitou **faz tudo menos excluir**: adiciona e edita itens, põe no carrinho e **conclui** (mantido pelo designer). Quem não criou vê **Sair da compra** no lugar de Excluir. Remover o parceiro tira cada um das compras do outro. Mudanças chegam **na hora** (tempo real do Supabase) e os lembretes por push vão também para quem aceitou. Cartão mostra "Com <nome>". Tela Parceiros mora no Perfil; convites recebidos aparecem no topo do Início. |
| 4/12 | **Etapa 7 (Figma aprovado e código): lembretes por push.** Envio pelo **Worker da Cloudflare a cada minuto** (cron `* * * * *`), sem serviço novo: `claim_due_reminders()` no Supabase separa e anota os lembretes vencidos (só compras ainda agendadas e no futuro; tolerância de 15 min; remarcar libera de novo) e o Worker cifra e manda (Web Push com VAPID, sem biblioteca). **Permissão pedida ao agendar**: depois da primeira compra agendada com lembrete, folha "Quer receber os lembretes?" (uma vez por aparelho); depois, só em Perfil → Lembretes. **iPhone sem o app instalado**: a folha e a tela mostram "Como instalar" (abre o convite de instalação). Aviso: "<nome> é amanhã" + "Sábado, 9h · orçamento de R$ X. Toque para revisar a lista."; tocar abre a compra. Um aparelho avisa uma conta só; sair da conta apaga a inscrição. Chave secreta do Supabase só como segredo do Worker. |
| 4/12 | **Etapa 6 (Figma aprovado e código): dashboard por categoria** dentro do Fechamento (entre os valores e a lista; aparece também pelo Histórico). Base = **soma do app** (itens no carrinho com preço), nas 9 categorias fixas; percentuais inteiros fecham 100 (maiores restos). Barra de fatias + **todas as categorias com gasto** (designer preferiu não cortar nas 5 maiores). Cada categoria se compara com a **compra finalizada anterior** (a mais recente antes desta com algum preço): **vermelho com seta para cima = gastou mais** (mantido vermelho pelo designer), verde para baixo = menos, "Igual a <mês>" abaixo de R$ 1, "Não teve em <mês>" se a categoria é nova. Sem compra anterior: legenda "Na próxima compra, cada categoria se compara com esta". Sem item com preço: o bloco não aparece. |
| 3/12 | **Etapa 5 (Figma aprovado e código): navegação.** Novo plano (pedido do designer): 5 navegação · 6 dashboard por categoria · 7 agenda com push · 8 parceiros. **Barra de abas** Compras · Agenda · Histórico · Perfil (ativa com ícone num quadrado `bg/brand-subtle` e contorno em cima, ajustes do designer). **Perfil vira menu**; dados ficam em **Dados pessoais** (foto, nome, e-mail só leitura, aniversário dd/mm e telefone, ambos opcionais; **sem CPF**). **Parceiros mora dentro do menu** (não vira aba). **Agenda com calendário**: setas passam os meses; tocar num dia vazio (de hoje em diante) abre **Agendar compra** nesse dia (nome, orçamento obrigatório, horário, lembretes 2 dias / 1 dia / 1 hora / 30 min, padrão 1 dia + 1 hora); dia com compra mostra os cartões e "Agendar outra compra neste dia". Lembretes ficam salvos (`purchases.reminders`); o **aviso de verdade (push) chega na etapa 7**; até lá, avisos dentro do app. Para a etapa 8: convite por e-mail com resposta genérica ("Se essa pessoa tiver conta…"), convites para compras só entre parceiros. |
| 3/12 | **Etapa 4 (Figma aprovado e código):** ao concluir, a pessoa digita **quanto deu no caixa** (campo começa vazio; a soma do app aparece como referência; sem valor não conclui). **Fechamento** = tela 18 nova: Gauge orçamento vs. caixa (dentro = 100%; acima = orçamento ÷ caixa, arredondado para baixo, para 99% nunca virar 100%), frase com o que sobrou ou passou, valores (Caixa, Orçamento, Somado no app) e a diferença caixa × app. Cores do gauge: verde 100%, âmbar 80–99%, vermelho < 80%. **Voltar do Fechamento logo depois de concluir leva ao Início** (pedido do designer); aberto pelo histórico, volta para o histórico. Compras finalizadas antes desta etapa usam a soma do app no gauge. |
| 3/12 | **Etapa 3 (Figma aprovado e código):** **9 categorias fixas** (Hortifrúti, Carnes e ovos, Laticínios e frios, Padaria, Mercearia, Bebidas, Limpeza, Higiene, Outros), cada uma com sugestões; o app **adivinha a categoria pelo nome** e dá para trocar (`src/lib/categories.ts`). Seletor = **cartões com imagem colorida** (fundo pastel, ícone vibrante, cor diferente por categoria), 2 e meio na tela. **Nova compra pergunta o modo**: montar a lista antes (Montagem → "Começar a compra") ou listar enquanto compra (direto no mercado); o último modo fica salvo. No mercado: **tocar no círculo põe no carrinho** com a quantidade e o preço planejados; **arrastar para a esquerda** mostra Carrinho e Remover (no carrinho, só Remover, que volta para Pendentes); soltar no meio deixa aberto, tocar fecha. "Concluir compra" fica **no fim da aba No carrinho**. Sem ação ao arrastar até o fim. |
| 3/12 | **Etapa 2 (Figma aprovado e código):** Início lista as **3 compras mais recentes** (em andamento → agendadas, da mais próxima → finalizadas, da mais recente), com "Ver histórico". **Histórico agrupado por mês** (da criação; agendadas pela agenda). **Tocar numa finalizada abre o resumo** (tela 18, só leitura); as outras abrem a compra (`/compra?id=`). Segurar: **Usar como modelo** (folha Nova compra com nome do mês, orçamento da origem e a lista toda em Pendentes, sem preço) e **Excluir compra** (com confirmação; apaga na conta). Com o Início novo, **"Concluir compra" foi para a tela da compra** (provisório até a etapa 4). |
| 3/12 | **Etapa 1 (código): compras na nuvem** (Supabase fase B). Tabelas `purchases` (situação: agendada, em montagem, comprando, finalizada; agenda e valor do caixa já previstos) e `purchase_items` (com categoria), RLS por dono. O aparelho continua sendo a fonte do que aparece na tela; a sincronização (`src/lib/sync.ts`) sobe as marcas e baixa as compras da conta. A compra antiga do aparelho sobe sozinha. **Concluir agora guarda a compra como finalizada** (antes apagava); o Início segue igual até a etapa 2. Sair limpa as compras do aparelho quando tudo já subiu. |
| 3/12 | **Plano da V2 aprovado** (8 etapas, cada uma Figma → aprovação → código → PR): 0 ajustes da plataforma · 1 compras na nuvem (Supabase fase B) · 2 Início com lista de compras + histórico · 3 montagem → no mercado, com categorias e sugestões · 4 fechamento com valor do caixa e gauge · 5 dashboard por categoria · 6 agenda, lembretes e push · 7 parceiros. Decisões: **ping automático diário** no Supabase (cron da Cloudflare) em vez do plano Pro; **várias compras em andamento** ao mesmo tempo; **categorias fixas do app**, cada uma com sugestões; gauge = **orçamento vs. caixa** (dentro do orçamento = 100%; acima cai na proporção); dashboard **por compra** (fechamento e histórico). Histórico e compra compartilhada deixam de estar fora do escopo. |
| 3/12 | **Etapa 0 (código):** sem zoom ao tocar nos campos (`maximum-scale=1`; campos já em 16 px); folha sobe com o teclado e arrasta para fechar; Meu perfil entra pela direita (web: animação na tela; app: `slide_from_right` no Stack); Worker da Cloudflare (`worker/index.js`) consulta o Supabase todo dia às 06:17 UTC. Convite para instalar o app: **modal central** (pedido do designer, não folha), com o ícone do app no topo; iPhone mostra os passos do Safari, Android chama o instalador do Chrome. Só no navegador do celular, no Início, uma vez por abertura; "Agora não" não mostra mais. |
| 14/10 | Expo + TypeScript; repositório público. |
| 14/10 | Paleta = seção **Branding** do Figma (não as paletas do ChatGPT); escalas tonais geradas em OKLCH com as cores da marca fixas. |
| 14/10 | Âmbar e vermelho para alertas de orçamento; laranja fica como cor de marca. |
| 14/10 | Light e Dark desde o início; **Dark em cacau** (`neutral/950`), não verde-escuro. |
| 14/10 | Tipografia: Lilita One (títulos) + Nunito Sans (resto). |
| 14/10 | Texto escuro sobre o verde-limão (branco tem contraste 2,4:1). Pedido de branco foi cancelado pelo designer — **não reabrir**. |
| 14/10 | Plano de telas v2: entrada com Splash, Boas-vindas, Login, Cadastro, Esqueci a senha; login obrigatório com Apple, Google e e-mail. |
| 14/10 | Telas em 390×844. |
| 14/10 | Mensagens de erro de login genéricas (não revelam se o e-mail existe). No cadastro, "este e-mail já tem conta" é aceito (padrão de mercado). |
| 14/10 | Orçamento obrigatório ao criar compra; saldo é o número em destaque no resumo. |
| 14/10 | Usar o **laranja (`bg/accent`) em partes dos componentes** para o app não ficar todo verde (ex.: barra de progresso, stepper, subtotal). Cuidado para não confundir com o âmbar de alerta na tela 12. |
| 14/10 | Uso pessoal sem lojas: **web app instalável (PWA)** no iPhone. Login com Apple fica indisponível nessa fase. |
| 16/10 | **Visual sem contornos** (pedido do designer, início da V2): containers e componentes não têm borda; itens de cartão/lista se separam com o `Divider` recuado. Campos: fundo `bg/subtle`; foco = `bg/brand-subtle`, erro = `bg/danger-subtle` (sem anel). Controles desmarcados (Checkbox, Radio, item pendente) = nova cor `bg/control`; Radio marcado = círculo `bg/brand` com ponto. Button Danger = fundo `bg/danger-subtle`. Tab ativa com raio md e trilha do Tabs com raio lg. Tokens sincronizados (brand-subtle mais forte, neutros, bordas com opacidade). |
| 16/10 | **Aviso de atualização do PWA** (pedido do designer): a versão nova espera e o app mostra um aviso fixo no rodapé; "Atualizar" recarrega já na versão nova. Fim de re-adicionar o app à Tela de Início. |
| 16/10 | **Supabase no ar (projeto `rancho`, São Paulo).** A `EXPO_PUBLIC_SUPABASE_URL` é a Project URL **sem** `/rest/v1` (com ele o cadastro dava 404; o app agora corta esse final). Testes no iPhone ok: cadastro, nome e foto (tabela `profiles` e bucket `avatars`), sair/entrar, nova senha por link, excluir conta. O link de nova senha falhou uma vez ("Este link expirou") e funcionou no pedido seguinte: provável link antigo; cada pedido invalida o anterior. |
| 16/10 | **Supabase em duas fases:** A = contas reais (login, cadastro sem confirmação de e-mail, nova senha por link, perfil com nome e foto, excluir conta); B = dados da compra, depois dos esboços da V2. Google fica para depois. |
| 16/10 | Tela extra **14c · Aparência** (pedido do designer): Automático (padrão, segue o aparelho), Claro ou Escuro; vale na hora e fica salvo no aparelho. No código, `useOnda()` passa a respeitar a preferência antes do `useColorScheme()`. |
| 16/10 | Tela extra **14b · Foto de perfil** (pedido do designer): foto escolhida pelo seletor do sistema, recorte em círculo, remover volta à inicial. Fica só no aparelho até existir serviço de contas. |
| 16/10 | **Concluir compra = resumo e recomeça**: mostra gasto final e o que ficou de fora; ao confirmar, a compra é apagada e o Início volta ao vazio. Sem histórico no MVP. Tela 13 deixa de ser opcional. |
| 16/10 | Uma compra por vez no MVP: com compra aberta, o Início mostra a 06b ("Continuar" / "Concluir"). |
| 16/10 | Alerta de orçamento: **âmbar a partir de 80%** do orçamento; vermelho quando passa. Nada é bloqueado. |
| 16/10 | Na folha "Colocar no carrinho" o **preço é obrigatório**; item do carrinho abre a mesma folha para editar ou devolver para pendentes. |
| 15/10 | PWA: dados no aparelho com AsyncStorage (vale para web e nativo); service worker próprio gerado no build (sem biblioteca); deploy na Cloudflare via Workers com arquivos estáticos (`wrangler.jsonc`). Ícones do PWA provisórios até o ícone do app ser desenhado. |

## 7. Ambiente e ferramentas

- **Windows / PowerShell:** `npx` é bloqueado pela política de scripts → usar **`npx.cmd`** (ou o Bash). Não mudar a política de segurança.
- **GitHub CLI:** instalado em `C:\Program Files\GitHub CLI\gh.exe` (logado como `dylandesigner-max`).
- **Expo Go no iPhone:** exige a **mesma conta Expo** no computador (`npx.cmd expo login`) e no app Expo Go. Já configurado. Celular e computador na mesma Wi-Fi.
- **Figma via MCP:** escrever com `use_figma` seguindo as skills `figma-use` / `figma-generate-library` / `figma-generate-design`.
  - Copiar uma variante para dentro de um component set **perde as ligações de propriedade**; religar depois.
  - Folhas montadas sobre uma cópia de outra tela precisam de nomes de camada únicos (a cópia já tem "Topo").
  - Retorno do `use_figma` tem limite de ~20 KB (exportar SVGs grandes em partes).
  - **Contorno externo/interno não sobrevive ao export SVG** (o Figma engorda o desenho e cola formas vizinhas). Ler `fillGeometry` do vetor e desenhar o contorno por baixo com o dobro da espessura, como no `Logo` (corrigido em 16/10: as linhas ao lado do R saíam quebradas).

## 8. Distribuição (uso pessoal)

- Sem orçamento para App Store / Play Store. Sem Mac → não dá para instalar app nativo de graça.
- Caminho: **PWA** (Safari → Compartilhar → Adicionar à Tela de Início).
- Preferência do designer: **Cloudflare** (hospedagem) e **Supabase** (contas e banco).
- **Pronto (15/10):** manifesto, metas do iOS, ícones provisórios, dados no aparelho, abrir offline (service worker) e config da Cloudflare. Detalhes e passo a passo em [`docs/pwa.md`](docs/pwa.md).
- **Publicado (15/10):** https://rancho.dylan-dsgner.workers.dev, projeto da Cloudflare ligado ao GitHub (build `npm run build:web`, deploy `npx wrangler deploy`). Build ok.
- **Testado no iPhone (16/10):** instalação, uso offline e contas reais.
- **Falta:** desenhar o ícone do app no Figma.

## 9. Próximos passos

Plano da V2 (aprovado em 3/12; decisões na seção 6):

1. **Etapa 0, ajustes da plataforma:** no ar. Falta testar no iPhone (zoom, teclado na folha, arrastar, perfil, convite de instalar) e conferir o ping do Supabase nos Logs da Cloudflare.
2. **Etapa 1, compras na nuvem:** no ar (migração rodada). Falta testar no iPhone.
3. **Etapa 2, Início e histórico:** pronta no código (Figma 06 V2, 17 e 18). Falta testar no iPhone (segurar o cartão no Safari, excluir sincronizando entre aparelhos).
4. **Etapa 3, montar e comprar:** pronta no código (Figma 07 V2, 19 e 10 V2). Falta testar no iPhone (arrastar no Safari, rolar os cartões de categoria) e desenhar os vazios provisórios (lista da Montagem, abas, sem sugestões).
5. **Etapa 4, fechamento:** pronta no código (Figma V2 · 13 e V2 · 18 · Fechamento). Falta testar no iPhone.
6. **Etapa 5, navegação:** pronta no código (Figma V2 · 5 · Navegação). No ar (migração `20261203120000_navegacao_e_agenda.sql` rodada em 3/12). Falta testar no iPhone (barra de abas com a área segura, calendário, folha de agendar). Desenhar a dica da Agenda antes de tocar num dia (provisória). Possível: data na folha Nova compra.
7. **Etapa 6, dashboard por categoria:** pronta no código (Figma V2 · 6). Falta testar no iPhone.
8. **Etapa 7, push dos lembretes:** pronta no código (Figma V2 · 7). Migração `20261204120000_lembretes.sql` rodada em 4/12. Para ligar: gerar as chaves VAPID e cadastrar `EXPO_PUBLIC_VAPID_PUBLIC_KEY` (build), `VAPID_PRIVATE_KEY` e `SUPABASE_SECRET_KEY` (segredos do Worker) na Cloudflare ([`docs/lembretes.md`](docs/lembretes.md)). Falta testar no iPhone instalado. Desenhar o caso "navegador sem push" (provisório).
9. **Etapa 8, parceiros:** pronta no código (Figma V2 · 8). Para ligar: rodar a migração `20261205120000_parceiros.sql` ([`docs/supabase.md`](docs/supabase.md), seção Etapa 8). Falta testar com duas contas em dois celulares (convite, compartilhar, tempo real, sair da compra) e desenhar a confirmação "Sair da compra" (provisória).

Fora do plano, ainda pendente: ícone do app no Figma; e-mails do Supabase em português (SMTP próprio); login com Google; textos de Termos e Privacidade.
