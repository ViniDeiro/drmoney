import { neon } from '@neondatabase/serverless';

/**
 * Driver HTTP do Neon — funciona em Edge Runtime (sem TCP/WebSocket), uma
 * query por chamada. A connection string (DATABASE_URL) só existe no
 * ambiente do servidor, nunca é enviada ao navegador.
 */
export const sql = neon(process.env.DATABASE_URL ?? '');
