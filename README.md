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
- **Vercel Edge Functions + Neon (Postgres)** — só para a cópia de
  sincronização usada pelo painel `/admin` (ver abaixo). Opcional: o app
  funciona 100% sem isso, só localmente.

## Persistência

A fonte de verdade dos dados é sempre o **`localStorage` do navegador do
cliente** (`src/lib/storage.ts`) — o app funciona inteiro offline, sem
depender de rede ou de servidor.

Além disso, nesta fase de validação, cada alteração também é enviada em
segundo plano (melhor esforço, nunca bloqueia a UI) para uma cópia na nuvem
que só você acessa em `/admin`, com uma chave secreta — é assim que dá pra
conferir os lançamentos do cliente sem precisar pedir print ou backup. Isso é
avisado para o cliente no rodapé do próprio app. Ver `src/lib/cloudSync.ts` e
`api/sync.ts`.

## Estrutura

```
src/
  types/        modelo de dados (AppState, YearData, Item, Entrada, ...)
  constants/    meses, as 4 funções do dinheiro, presets de regra, seed inicial
  lib/          funções puras: cálculo, formatação, regra, rateio casal,
                migração/validação de estado, csv, storage, leitura de
                planilha, sincronização com a nuvem
  hooks/        useDrMoneyState (estado + mutações), useToast
  components/
    ui/         átomos reaproveitados (Card, Kpi, Pill, Eyebrow)
    fields/     inputs controlados (MoneyInput, TextInput, ArmedButton)
    layout/     Header
    monitor/    painel de acompanhamento do mês (Channel, Sparkline)
    tabs/       as 6 seções do app (Lançamentos, Ano inteiro, Casal, Saldos,
                Regras, Dados) — Dados inclui o assistente de importação de
                planilha (Excel/CSV)
  admin/        painel somente-leitura em /admin (lista de sessões + detalhe)

api/             funções serverless da Vercel (Edge Runtime)
  sync.ts               recebe a cópia de sincronização do app (POST)
  admin/sessions.ts     lista as sessões sincronizadas (GET, autenticado)
  admin/session.ts      devolve os dados de uma sessão (GET, autenticado)
  _lib/                 validação de payload, cliente Neon, autenticação —
                        sem imports de src/ (bundler da Vercel processa
                        api/ isolado do build do Vite)

neon/
  schema.sql     tabela drmoney_sessions — rode uma vez no SQL Editor do
                 Neon (ver "Deploy na Vercel" abaixo)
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

Para testar as rotas `/api` e o painel `/admin` localmente, use a CLI da
Vercel (`npm i -g vercel && vercel dev`) — ela roda as Edge Functions de
verdade. Com `npm run dev` puro (só Vite), o app inteiro funciona
normalmente, só a sincronização com a nuvem falha silenciosamente (esperado —
o localStorage continua sendo a fonte de verdade).

## Deploy na Vercel

1. Suba este repositório no GitHub/GitLab e importe o projeto na Vercel (ou
   rode `vercel` pela CLI). Framework preset: **Vite**. Nenhuma configuração
   extra é necessária — `vercel.json` já cuida do rewrite para o app
   funcionar em `/admin` também.

2. **Banco para a sincronização (opcional, mas necessário para `/admin`
   funcionar):**
   - Crie um projeto em [neon.tech](https://neon.tech) (grátis para esse
     volume de uso) — ou use um que você já tenha.
   - Abra o **SQL Editor** no painel do Neon, cole o conteúdo de
     [`neon/schema.sql`](neon/schema.sql) e rode. Isso cria a tabela
     `drmoney_sessions` (uma linha por sessão sincronizada).
   - No painel do projeto, aba **Connect**, copie a connection string
     `DATABASE_URL` (a "pooled", recomendada para a maioria dos usos).

3. **Variáveis de ambiente:** no projeto na Vercel, em **Settings →
   Environment Variables**, crie duas:
   - `DATABASE_URL` — a connection string copiada acima.
   - `ADMIN_KEY` — uma senha longa e aleatória escolhida por você
     (`openssl rand -hex 32`, por exemplo). É o que você vai digitar pra
     entrar em `/admin` — guarde com cuidado, ela dá acesso aos dados
     financeiros sincronizados.

   Se você já colou a `DATABASE_URL` em algum lugar (chat, terminal, etc.)
   antes de configurá-la só como variável de ambiente, vale resetar a senha
   no painel do Neon (Settings → Reset password) depois de configurar tudo.

4. Faça o deploy (ou re-deploy, se já tinha implantado antes de adicionar as
   variáveis). Acesse `https://SEU-PROJETO.vercel.app/admin` e entre com a
   `ADMIN_KEY`.

Sem os passos 2 e 3, o app funciona normalmente para o cliente (tudo local),
só o painel `/admin` não vai ter nenhuma sessão pra mostrar.
