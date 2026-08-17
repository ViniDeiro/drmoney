import { chaveAutorizada } from '../_lib/auth';
import { sql } from '../_lib/db';

export const config = { runtime: 'edge' };

interface Linha {
  id: string;
  email: string;
  nome: string;
  ano_ativo: number | null;
  modo: string | null;
  updated_at: string | null;
  created_at: string;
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
      select u.id, u.email, u.nome, s.ano_ativo, s.modo, s.updated_at, u.created_at
      from drmoney_users u
      left join drmoney_states s on s.user_id = u.id
      order by coalesce(s.updated_at, u.created_at) desc
      limit 200
    `) as Linha[];
  } catch (erro) {
    console.error('GET /api/admin/sessions falhou:', erro);
    return new Response('Storage error', { status: 502 });
  }

  const sessoes = linhas.map((l) => ({
    sessionId: l.id,
    email: l.email,
    nome: l.nome,
    anoAtivo: l.ano_ativo,
    modo: l.modo,
    updatedAt: l.updated_at ? new Date(l.updated_at).getTime() : new Date(l.created_at).getTime(),
    temDados: l.updated_at !== null,
  }));

  return new Response(JSON.stringify({ sessoes }), { status: 200, headers: { 'content-type': 'application/json' } });
}
