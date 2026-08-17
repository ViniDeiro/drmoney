import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

/**
 * Driver HTTP do Neon — funciona em Edge Runtime (sem TCP/WebSocket), uma
 * query por chamada. A connection string (DATABASE_URL) só existe no
 * ambiente do servidor, nunca é enviada ao navegador.
 *
 * Construído sob demanda (não no escopo do módulo): se DATABASE_URL estiver
 * ausente ou inválida, o erro só acontece dentro do try/catch de quem chamar
 * `sql`, virando uma resposta JSON de erro normal — em vez de derrubar a
 * função inteira na inicialização (o que a Vercel mostra como uma página de
 * erro genérica, sem JSON, pro navegador não conseguir nem interpretar).
 */
let cliente: NeonQueryFunction<false, false> | null = null;

function obterCliente(): NeonQueryFunction<false, false> {
  if (!cliente) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL não configurada no ambiente.');
    cliente = neon(url);
  }
  return cliente;
}

export function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  return obterCliente()(strings, ...values);
}
