/** Resposta de erro em JSON consistente — sempre com content-type, pro cliente conseguir parsear. */
export function jsonErro(status: number, erro: string): Response {
  return new Response(JSON.stringify({ erro }), { status, headers: { 'content-type': 'application/json' } });
}

export function jsonOk(body: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(body), {
    ...init,
    status: init?.status ?? 200,
    headers: { 'content-type': 'application/json', ...init?.headers },
  });
}
