import { jsonOk } from '../_lib/http';
import { cookieDeLogout } from '../_lib/userAuth';

export const config = { runtime: 'edge' };

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  return jsonOk({ ok: true }, { headers: { 'set-cookie': cookieDeLogout() } });
}
