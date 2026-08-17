import { sql } from '../_lib/db';
import { usuarioDaRequisicao } from '../_lib/userAuth';

export const config = { runtime: 'edge' };

interface LinhaUsuario {
  id: string;
  email: string;
  nome: string;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const sessao = await usuarioDaRequisicao(request);
  if (!sessao) {
    return new Response(JSON.stringify({ user: null }), { status: 200, headers: { 'content-type': 'application/json' } });
  }

  try {
    const linhas = (await sql`select id, email, nome from drmoney_users where id = ${sessao.userId} limit 1`) as LinhaUsuario[];
    const usuario = linhas[0];
    if (!usuario) {
      return new Response(JSON.stringify({ user: null }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return new Response(JSON.stringify({ user: usuario }), { status: 200, headers: { 'content-type': 'application/json' } });
  } catch {
    return new Response(JSON.stringify({ user: null }), { status: 200, headers: { 'content-type': 'application/json' } });
  }
}
