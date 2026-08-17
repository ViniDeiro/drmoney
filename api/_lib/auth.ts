/**
 * Autenticação simples das rotas /api/admin/*: uma chave secreta definida
 * em ADMIN_KEY (variável de ambiente da Vercel, nunca exposta ao navegador).
 * Suficiente para "primeiro momento" — não é um sistema de login completo.
 */
export function chaveAutorizada(request: Request): boolean {
  const esperado = process.env.ADMIN_KEY;
  if (!esperado) return false;

  const header = request.headers.get('authorization');
  const doHeader = header?.startsWith('Bearer ') ? header.slice('Bearer '.length) : null;

  const url = new URL(request.url);
  const doQuery = url.searchParams.get('key');

  const recebido = doHeader ?? doQuery;
  return recebido !== null && recebido === esperado;
}
