import { getSessionId } from '@/lib/sessionId';
import type { AppState } from '@/types';

/**
 * Envia uma cópia do estado para revisão do consultor. Melhor esforço:
 * o localStorage do navegador continua sendo a fonte de verdade — se essa
 * chamada falhar (offline, função não implantada, etc.), nada é perdido.
 */
export function enviarParaNuvem(state: AppState): void {
  fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: getSessionId(), state }),
    keepalive: true,
  }).catch(() => {});
}
