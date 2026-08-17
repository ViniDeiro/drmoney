import { sql } from '../_lib/db';
import { jsonOk } from '../_lib/http';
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
    return jsonOk({ user: null });
  }

  try {
    const linhas = (await sql`select id, email, nome from drmoney_users where id = ${sessao.userId} limit 1`) as LinhaUsuario[];
    return jsonOk({ user: linhas[0] ?? null });
  } catch (erro) {
    console.error('GET /api/auth/me falhou:', erro);
    return jsonOk({ user: null });
  }
}
