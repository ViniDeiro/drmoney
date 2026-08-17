import { sql } from './_lib/db';
import { jsonErro, jsonOk } from './_lib/http';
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
    return jsonErro(401, 'Não autenticado.');
  }

  if (request.method === 'GET') {
    try {
      const linhas = (await sql`
        select state, updated_at from drmoney_states where user_id = ${sessao.userId} limit 1
      `) as LinhaEstado[];
      const linha = linhas[0];
      if (!linha) {
        return jsonOk({ state: null });
      }
      return jsonOk({ state: linha.state, updatedAt: new Date(linha.updated_at).getTime() });
    } catch (erro) {
      console.error('GET /api/state falhou:', erro);
      return jsonErro(502, 'Erro ao carregar.');
    }
  }

  if (request.method === 'PUT') {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return jsonErro(413, 'Payload grande demais.');
    }

    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return jsonErro(400, 'JSON inválido.');
    }

    const sane = sanitizeState(body);
    if (!sane) {
      return jsonErro(400, 'Estado inválido.');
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
      return jsonOk({ ok: true });
    } catch (erro) {
      console.error('PUT /api/state falhou:', erro);
      return jsonErro(502, 'Erro ao salvar.');
    }
  }

  return new Response('Method Not Allowed', { status: 405 });
}
