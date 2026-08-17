const CHAVE = 'drmoney:sessionId';

/**
 * Identificador aleatório e persistente deste navegador, usado só para
 * particionar a cópia de sincronização na nuvem — não é um login, não
 * identifica a pessoa, e não sai do armazenamento local do dispositivo
 * além do que é enviado a /api/sync.
 */
export function getSessionId(): string {
  try {
    const existente = window.localStorage.getItem(CHAVE);
    if (existente) return existente;
    const id = crypto.randomUUID();
    window.localStorage.setItem(CHAVE, id);
    return id;
  } catch {
    return 'sem-sessao';
  }
}
