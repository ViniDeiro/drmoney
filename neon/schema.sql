-- Rode isso uma vez no SQL Editor do seu projeto Neon
-- (console.neon.tech → seu projeto → SQL Editor → colar → Run).

create table if not exists drmoney_sessions (
  id text primary key,
  nome text not null default 'Pessoa 1',
  ano_ativo integer not null,
  modo text not null default 'individual',
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists drmoney_sessions_updated_at_idx
  on drmoney_sessions (updated_at desc);

-- Não há Row Level Security aqui (isso é um recurso do Supabase, não do
-- Postgres puro do Neon). O controle de acesso é feito inteiramente pelas
-- funções em api/: a connection string (DATABASE_URL) só existe no servidor,
-- e as rotas /api/admin/* exigem a ADMIN_KEY. O navegador do cliente nunca
-- fala diretamente com o banco.
