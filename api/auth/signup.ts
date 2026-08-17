import { sql } from '../_lib/db';
import { jsonErro, jsonOk } from '../_lib/http';
import { assinarToken, cookieDeLogin, jwtConfigurado } from '../_lib/userAuth';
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

  const { email, password, nome } = body as Record<string, unknown>;
  const emailNorm = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const nomeNorm = typeof nome === 'string' ? nome.trim().slice(0, NOME_MAX) : '';

  if (!emailValido(emailNorm)) {
    return jsonErro(400, 'E-mail inválido.');
  }
  if (typeof password !== 'string' || !senhaValida(password)) {
    return jsonErro(400, `A senha precisa ter pelo menos ${SENHA_MIN_LEN} caracteres.`);
  }
  if (!nomeNorm) {
    return jsonErro(400, 'Informe seu nome.');
  }

  try {
    const existentes = (await sql`select id from drmoney_users where email = ${emailNorm} limit 1`) as Array<{ id: string }>;
    if (existentes.length > 0) {
      return jsonErro(409, 'Já existe uma conta com esse e-mail.');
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
    return jsonOk({ user: { id: usuario.id, email: usuario.email, nome: nomeNorm } }, { headers: { 'set-cookie': cookieDeLogin(token) } });
  } catch (erro) {
    console.error('signup falhou:', erro);
    return jsonErro(500, 'Não foi possível criar a conta. Tente de novo.');
  }
}
