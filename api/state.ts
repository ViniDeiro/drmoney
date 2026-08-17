import { sql } from './_lib/db';
import { sanitizeState } from './_lib/sanitizeState';
import { usuarioDaRequisicao } from './_lib/userAuth';

export const config = { runtime: 'edge' };

const MAX_BODY_BYTES = 300_000;

interface LinhaEstado {
  state: unknown;
  updated_at: string;
}

export default async function handler(request: Request): Promise<Response> {
  const sessao = await usuarioDaRequisicao(request);
  if (!sessao) {
    return new Response(JSON.stringify({ erro: 'Não autenticado.' }), { status: 401, headers: { 'content-type': 'application/json' } });
  }

  if (request.method === 'GET') {
    try {
      const linhas = (await sql`
        select state, updated_at from drmoney_states where user_id = ${sessao.userId} limit 1
      `) as LinhaEstado[];
      const linha = linhas[0];
      if (!linha) {
        return new Response(JSON.stringify({ state: null }), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      return new Response(JSON.stringify({ state: linha.state, updatedAt: new Date(linha.updated_at).getTime() }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    } catch {
      return new Response(JSON.stringify({ erro: 'Erro ao carregar.' }), { status: 502, headers: { 'content-type': 'application/json' } });
    }
  }

  if (request.method === 'PUT') {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return new Response(JSON.stringify({ erro: 'Payload grande demais.' }), { status: 413, headers: { 'content-type': 'application/json' } });
    }

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return new Response(JSON.stringify({ erro: 'JSON inválido.' }), { status: 400, headers: { 'content-type': 'application/json' } });
    }

    const sane = sanitizeState(body);
    if (!sane) {
      return new Response(JSON.stringify({ erro: 'Estado inválido.' }), { status: 400, headers: { 'content-type': 'application/json' } });
    }

    try {
      await sql`
        insert into drmoney_states (user_id, state, ano_ativo, modo, updated_at)
        values (${sessao.userId}, ${JSON.stringify(sane)}::jsonb, ${sane.anoAtivo}, ${sane.modo}, now())
        on conflict (user_id) do update set
          state = excluded.state,
          ano_ativo = excluded.ano_ativo,
          modo = excluded.modo,
          updated_at = excluded.updated_at
      `;
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
    } catch {
      return new Response(JSON.stringify({ erro: 'Erro ao salvar.' }), { status: 502, headers: { 'content-type': 'application/json' } });
    }
  }

  return new Response('Method Not Allowed', { status: 405 });
}
