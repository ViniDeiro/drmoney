import { sql } from './_lib/db';
import { sanitizeState } from './_lib/sanitizeState';

export const config = { runtime: 'edge' };

const MAX_BODY_BYTES = 300_000;
const SESSION_ID_RE = /^[a-zA-Z0-9-]{8,64}$/;

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return new Response('Payload too large', { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }
  if (typeof body !== 'object' || body === null) {
    return new Response('Invalid payload', { status: 400 });
  }

  const { sessionId, state } = body as Record<string, unknown>;
  if (typeof sessionId !== 'string' || !SESSION_ID_RE.test(sessionId)) {
    return new Response('Invalid sessionId', { status: 400 });
  }

  const sane = sanitizeState(state);
  if (!sane) {
    return new Response('Invalid state', { status: 400 });
  }

  try {
    await sql`
      insert into drmoney_sessions (id, nome, ano_ativo, modo, state, updated_at)
      values (${sessionId}, ${sane.pessoas.p1.nome}, ${sane.anoAtivo}, ${sane.modo}, ${JSON.stringify(sane)}::jsonb, now())
      on conflict (id) do update set
        nome = excluded.nome,
        ano_ativo = excluded.ano_ativo,
        modo = excluded.modo,
        state = excluded.state,
        updated_at = excluded.updated_at
    `;
  } catch {
    return new Response('Storage error', { status: 502 });
  }

  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
}
