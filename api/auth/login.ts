import { sql } from '../_lib/db';
import { jsonErro, jsonOk } from '../_lib/http';
import { assinarToken, cookieDeLogin, jwtConfigurado } from '../_lib/userAuth';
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
  if (!jwtConfigurado()) {
    return jsonErro(500, 'Servidor mal configurado (JWT_SECRET ausente). Avise quem administra o app.');
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return jsonErro(413, 'Requisição grande demais.');
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return jsonErro(400, 'JSON inválido.');
  }
  if (typeof body !== 'object' || body === null) {
    return jsonErro(400, 'Corpo inválido.');
  }

  const { email, password } = body as Record<string, unknown>;
  const emailNorm = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!emailValido(emailNorm) || typeof password !== 'string' || !password) {
    return jsonErro(401, ERRO_GENERICO);
  }

  try {
    const linhas = (await sql`
      select id, email, password_hash, nome from drmoney_users where email = ${emailNorm} limit 1
    `) as LinhaUsuario[];
    const usuario = linhas[0];
    if (!usuario || !(await conferirSenha(password, usuario.password_hash))) {
      return jsonErro(401, ERRO_GENERICO);
    }

    const token = await assinarToken({ sub: usuario.id, email: usuario.email });
    return jsonOk({ user: { id: usuario.id, email: usuario.email, nome: usuario.nome } }, { headers: { 'set-cookie': cookieDeLogin(token) } });
  } catch (erro) {
    console.error('login falhou:', erro);
    return jsonErro(500, 'Não foi possível entrar. Tente de novo.');
  }
}
