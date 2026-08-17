-- Rode isso uma vez no SQL Editor do seu projeto Neon
-- (console.neon.tech → seu projeto → SQL Editor → colar → Run).
--
-- Se você já tinha rodado uma versão anterior deste arquivo (com a tabela
-- drmoney_sessions, de sincronização anônima), pode apagá-la — ela foi
-- substituída por contas de verdade (drmoney_users + drmoney_states):
--   drop table if exists drmoney_sessions;

create extension if not exists pgcrypto;

create table if not exists drmoney_users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  nome text not null default 'Pessoa 1',
  created_at timestamptz not null default now()
);

-- Um estado (todo o prontuário financeiro) por usuário.
create table if not exists drmoney_states (
  user_id uuid primary key references drmoney_users(id) on delete cascade,
  state jsonb not null,
  ano_ativo integer not null,
  modo text not null default 'individual',
  updated_at timestamptz not null default now()
);

create index if not exists drmoney_states_updated_at_idx
  on drmoney_states (updated_at desc);

-- Não há Row Level Security aqui (isso é um recurso do Supabase, não do
-- Postgres puro do Neon). O controle de acesso é feito inteiramente pelas
-- funções em api/: a connection string (DATABASE_URL) só existe no servidor,
-- as rotas de estado exigem um cookie de sessão válido (login), e as rotas
-- /api/admin/* exigem a ADMIN_KEY. O navegador nunca fala diretamente com o
-- banco.
