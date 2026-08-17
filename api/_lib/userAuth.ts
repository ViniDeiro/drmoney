import { SignJWT, jwtVerify } from 'jose';

export const COOKIE_NAME = 'drmoney_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 dias

function segredo(): Uint8Array {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error('JWT_SECRET não configurado');
  return new TextEncoder().encode(s);
}

/** Checagem rápida pra falhar cedo (antes de gravar no banco) se faltar configurar o ambiente. */
export function jwtConfigurado(): boolean {
  return !!process.env.JWT_SECRET;
}

export interface SessaoPayload {
  sub: string; // user_id
  email: string;
}

export async function assinarToken(payload: SessaoPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(segredo());
}

async function verificarToken(token: string): Promise<SessaoPayload | null> {
  try {
    const { payload } = await jwtVerify(token, segredo());
    if (typeof payload.sub !== 'string' || typeof payload.email !== 'string') return null;
    return { sub: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

function lerCookie(request: Request, nome: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const parte of header.split(';')) {
    const eq = parte.indexOf('=');
    if (eq === -1) continue;
    const chave = parte.slice(0, eq).trim();
    if (chave === nome) return decodeURIComponent(parte.slice(eq + 1).trim());
  }
  return null;
}

/** Lê e valida o cookie de sessão de uma requisição. Retorna null se ausente/inválido/expirado. */
export async function usuarioDaRequisicao(request: Request): Promise<{ userId: string; email: string } | null> {
  const token = lerCookie(request, COOKIE_NAME);
  if (!token) return null;
  const payload = await verificarToken(token);
  if (!payload) return null;
  return { userId: payload.sub, email: payload.email };
}

const COOKIE_BASE = `Path=/; HttpOnly; Secure; SameSite=Lax`;

export function cookieDeLogin(token: string): string {
  return `${COOKIE_NAME}=${encodeURIComponent(token)}; ${COOKIE_BASE}; Max-Age=${MAX_AGE_SECONDS}`;
}

export function cookieDeLogout(): string {
  return `${COOKIE_NAME}=; ${COOKIE_BASE}; Max-Age=0`;
}
