import { sql } from '../_lib/db';
import { assinarToken, cookieDeLogin } from '../_lib/userAuth';
import { emailValido, gerarHashSenha, senhaValida, SENHA_MIN_LEN } from '../_lib/password';

export const config = { runtime: 'edge' };

const MAX_BODY_BYTES = 5_000;
const NOME_MAX = 120;

interface LinhaUsuario {
  id: string;
  email: string;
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

  const { email, password, nome } = body as Record<string, unknown>;
  const emailNorm = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const nomeNorm = typeof nome === 'string' ? nome.trim().slice(0, NOME_MAX) : '';

  if (!emailValido(emailNorm)) {
    return new Response(JSON.stringify({ erro: 'E-mail inválido.' }), { status: 400 });
  }
  if (typeof password !== 'string' || !senhaValida(password)) {
    return new Response(JSON.stringify({ erro: `A senha precisa ter pelo menos ${SENHA_MIN_LEN} caracteres.` }), { status: 400 });
  }
  if (!nomeNorm) {
    return new Response(JSON.stringify({ erro: 'Informe seu nome.' }), { status: 400 });
  }

  try {
    const existentes = (await sql`select id from drmoney_users where email = ${emailNorm} limit 1`) as Array<{ id: string }>;
    if (existentes.length > 0) {
      return new Response(JSON.stringify({ erro: 'Já existe uma conta com esse e-mail.' }), { status: 409 });
    }

    const hash = await gerarHashSenha(password);
    const criados = (await sql`
      insert into drmoney_users (email, password_hash, nome)
      values (${emailNorm}, ${hash}, ${nomeNorm})
      returning id, email
    `) as LinhaUsuario[];
    const usuario = criados[0];
    if (!usuario) throw new Error('insert sem retorno');

    const token = await assinarToken({ sub: usuario.id, email: usuario.email });
    return new Response(JSON.stringify({ user: { id: usuario.id, email: usuario.email, nome: nomeNorm } }), {
      status: 200,
      headers: { 'content-type': 'application/json', 'set-cookie': cookieDeLogin(token) },
    });
  } catch {
    return new Response(JSON.stringify({ erro: 'Não foi possível criar a conta. Tente de novo.' }), { status: 500 });
  }
}
