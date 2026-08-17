# Dr. Money — prontuário financeiro pessoal

App de planejamento financeiro baseado no método das quatro funções do dinheiro
(Manutenção, Crescimento, Proteção, Prazer). Reescrito com arquitetura modular a
partir de um componente único gerado por IA.

## Stack

- **React 19 + TypeScript** — tipagem estrita em todo o domínio financeiro.
- **Vite 8** — dev server e build do app.
- **Tailwind CSS 4** — estilização utilitária e responsiva.
- **Vitest** — testes unitários das funções puras de cálculo.
- **oxlint** — lint.
- **Vercel Edge Functions + Neon (Postgres)** — login/cadastro dos clientes,
  persistência do prontuário financeiro e o painel `/admin`. Sem isso
  configurado, o app não roda (precisa de conta pra usar) — ver "Deploy na
  Vercel" abaixo.

## Autenticação e persistência

Cada cliente **cria uma conta** (e-mail + senha) para usar o app. O banco
(Neon/Postgres) é a fonte de verdade dos dados: ao entrar, o prontuário é
carregado da conta; a cada alteração, é salvo de volta (com debounce). Isso
troca o modo 100% offline por acesso de qualquer aparelho, sem depender do
navegador onde os dados foram digitados a primeira vez.

- Senhas nunca são guardadas em texto puro — só o hash (PBKDF2-SHA256 via Web
  Crypto, 600 mil iterações, seguindo a recomendação atual da OWASP).
- A sessão é um cookie assinado (JWT via `jose`), `HttpOnly` + `Secure` +
  `SameSite=Lax` — não pode ser lido por JavaScript nem enviado em requisições
  de outros sites.
- Cada requisição às rotas de estado usa o `user_id` de dentro do próprio
  cookie assinado, nunca um id enviado pelo cliente — não dá pra um usuário
  ler ou sobrescrever os dados de outro.
- `/admin` continua separado: acesso por uma chave única (`ADMIN_KEY`), não
  pelo login dos clientes — é assim que você confere os lançamentos de
  qualquer cliente pra bater os números com ele.

Ver `src/auth/`, `api/auth/*.ts`, `api/state.ts` e `api/_lib/userAuth.ts`.

## Estrutura

```
src/
  types/        modelo de dados (AppState, YearData, Item, Entrada, ...)
  constants/    meses, as 4 funções do dinheiro, presets de regra, seed inicial
  lib/          funções puras: cálculo, formatação, regra, rateio casal,
                migração/validação de estado, csv, leitura de planilha
  auth/         useAuth (login/cadastro/logout) e a tela de login
  hooks/        useDrMoneyState (carrega/salva no banco + mutações), useToast
  components/
    ui/         átomos reaproveitados (Card, Kpi, Pill, Eyebrow)
    fields/     inputs controlados (MoneyInput, TextInput, ArmedButton)
    layout/     Header (com nome do usuário e logout)
    monitor/    painel de acompanhamento do mês (Channel, Sparkline)
    tabs/       as 6 seções do app (Lançamentos, Ano inteiro, Casal, Saldos,
                Regras, Dados) — Dados inclui o assistente de importação de
                planilha (Excel/CSV) e o backup manual em JSON
  admin/        painel somente-leitura em /admin (lista de clientes + detalhe)

api/             funções serverless da Vercel (Edge Runtime)
  auth/
    signup.ts          cria conta (POST) — hash da senha, cookie de sessão
    login.ts            autentica (POST) — cookie de sessão
    logout.ts           limpa o cookie (POST)
    me.ts                quem está logado, se alguém (GET)
  state.ts               carrega (GET) / salva (PUT) o prontuário do usuário logado
  admin/sessions.ts      lista os clientes cadastrados (GET, autenticado por ADMIN_KEY)
  admin/session.ts       devolve o prontuário de um cliente (GET, autenticado por ADMIN_KEY)
  _lib/                  hash de senha, JWT/cookie, validação de payload,
                        cliente Neon, autenticação do admin — sem imports de
                        src/ (bundler da Vercel processa api/ isolado do
                        build do Vite)

neon/
  schema.sql     tabelas drmoney_users e drmoney_states — rode uma vez no SQL
                 Editor do Neon (ver "Deploy na Vercel" abaixo)
```

A lógica de cálculo financeiro (`src/lib/*.ts`) é toda função pura, sem
dependência de React, e tem cobertura de testes em `*.test.ts` ao lado de cada
módulo. O mesmo vale para a validação de payload em `api/_lib/sanitizeState.ts`.

## Comandos

```bash
npm install
npm run dev            # servidor de desenvolvimento (só o app; /api não roda aqui)
npm run build           # typecheck (app + api) + build de produção
npm run test             # testes unitários
npx oxlint                # lint
```

`npm run dev` (só Vite) não serve as rotas `/api` — a tela de login aparece,
mas login/cadastro não completam (sem servidor pra autenticar). Para testar o
fluxo inteiro localmente, use a CLI da Vercel (`npm i -g vercel && vercel dev`)
com as variáveis de ambiente configuradas (ver abaixo, num `.env.local` que
**não** deve ir pro git — já está no `.gitignore`).

## Deploy na Vercel

1. Suba este repositório no GitHub/GitLab e importe o projeto na Vercel (ou
   rode `vercel` pela CLI). Framework preset: **Vite**. Nenhuma configuração
   extra é necessária — `vercel.json` já cuida do rewrite para o app
   funcionar em `/admin` também.

2. **Banco de dados:**
   - Crie um projeto em [neon.tech](https://neon.tech) (grátis para esse
     volume de uso) — ou use um que você já tenha.
   - Abra o **SQL Editor** no painel do Neon, cole o conteúdo de
     [`neon/schema.sql`](neon/schema.sql) e rode. Isso cria as tabelas
     `drmoney_users` (contas) e `drmoney_states` (um prontuário por conta).
   - No painel do projeto, aba **Connect**, copie a connection string
     `DATABASE_URL` (a "pooled", recomendada para a maioria dos usos).

3. **Variáveis de ambiente:** no projeto na Vercel, em **Settings →
   Environment Variables**, crie três:
   - `DATABASE_URL` — a connection string copiada acima.
   - `JWT_SECRET` — uma string longa e aleatória (`openssl rand -hex 32`).
     Assina o cookie de login dos clientes.
   - `ADMIN_KEY` — outra string longa e aleatória, separada da anterior. É o
     que você vai digitar pra entrar em `/admin` — guarde com cuidado, ela dá
     acesso aos dados financeiros de todos os clientes.

   Se você já colou a `DATABASE_URL` em algum lugar (chat, terminal, etc.)
   antes de configurá-la só como variável de ambiente, vale resetar a senha
   no painel do Neon (Settings → Reset password) depois de configurar tudo.

4. Faça o deploy (ou re-deploy, se já tinha implantado antes de adicionar as
   variáveis). O app pede pra criar conta/entrar assim que abre. Acesse
   `https://SEU-PROJETO.vercel.app/admin` e entre com a `ADMIN_KEY` pra ver
   os clientes cadastrados.

Sem os passos 2 e 3, o app não funciona — ele precisa do banco pra login e
para guardar os lançamentos.
