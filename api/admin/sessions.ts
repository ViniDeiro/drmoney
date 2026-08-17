import { chaveAutorizada } from '../_lib/auth';
import { sql } from '../_lib/db';

export const config = { runtime: 'edge' };

interface Linha {
  id: string;
  nome: string;
  ano_ativo: number;
  modo: string;
  updated_at: string;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  if (!chaveAutorizada(request)) {
    return new Response('Unauthorized', { status: 401 });
  }

  let linhas: Linha[];
  try {
    linhas = (await sql`
      select id, nome, ano_ativo, modo, updated_at
      from drmoney_sessions
      order by updated_at desc
      limit 200
    `) as Linha[];
  } catch {
    return new Response('Storage error', { status: 502 });
  }

  const sessoes = linhas.map((l) => ({
    sessionId: l.id,
    nome: l.nome,
    anoAtivo: l.ano_ativo,
    modo: l.modo,
    updatedAt: new Date(l.updated_at).getTime(),
  }));

  return new Response(JSON.stringify({ sessoes }), { status: 200, headers: { 'content-type': 'application/json' } });
}
