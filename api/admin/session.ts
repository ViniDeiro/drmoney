import { chaveAutorizada } from '../_lib/auth';
import { sql } from '../_lib/db';

export const config = { runtime: 'edge' };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface Linha {
  state: unknown;
  updated_at: string;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  if (!chaveAutorizada(request)) {
    return new Response('Unauthorized', { status: 401 });
  }

  const userId = new URL(request.url).searchParams.get('id');
  if (!userId || !UUID_RE.test(userId)) {
    return new Response('Invalid id', { status: 400 });
  }

  let linhas: Linha[];
  try {
    linhas = (await sql`
      select state, updated_at from drmoney_states where user_id = ${userId} limit 1
    `) as Linha[];
  } catch (erro) {
    console.error('GET /api/admin/session falhou:', erro);
    return new Response('Storage error', { status: 502 });
  }

  const linha = linhas[0];
  if (!linha) {
    return new Response('Not found', { status: 404 });
  }

  const body = { state: linha.state, updatedAt: new Date(linha.updated_at).getTime() };
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
}
