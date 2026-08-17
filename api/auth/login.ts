import { sql } from '../_lib/db';
import { assinarToken, cookieDeLogin } from '../_lib/userAuth';
import { conferirSenha, emailValido } from '../_lib/password';

export const config = { runtime: 'edge' };

const MAX_BODY_BYTES = 5_000;
const ERRO_GENERICO = 'E-mail ou senha incorretos.';

interface LinhaUsuario {
  id: string;
  email: string;
  password_hash: string;
  nome: string;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return new Response(JSON.stringify({ erro: 'Requisição grande demais.' }), { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(JSON.stringify({ erro: 'JSON inválido.' }), { status: 400 });
  }
  if (typeof body !== 'object' || body === null) {
    return new Response(JSON.stringify({ erro: 'Corpo inválido.' }), { status: 400 });
  }

  const { email, password } = body as Record<string, unknown>;
  const emailNorm = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!emailValido(emailNorm) || typeof password !== 'string' || !password) {
    return new Response(JSON.stringify({ erro: ERRO_GENERICO }), { status: 401 });
  }

  try {
    const linhas = (await sql`
      select id, email, password_hash, nome from drmoney_users where email = ${emailNorm} limit 1
    `) as LinhaUsuario[];
    const usuario = linhas[0];
    if (!usuario || !(await conferirSenha(password, usuario.password_hash))) {
      return new Response(JSON.stringify({ erro: ERRO_GENERICO }), { status: 401 });
    }

    const token = await assinarToken({ sub: usuario.id, email: usuario.email });
    return new Response(JSON.stringify({ user: { id: usuario.id, email: usuario.email, nome: usuario.nome } }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'set-cookie': cookieDeLogin(token) },
    });
  } catch {
    return new Response(JSON.stringify({ erro: 'Não foi possível entrar. Tente de novo.' }), { status: 500 });
  }
}
