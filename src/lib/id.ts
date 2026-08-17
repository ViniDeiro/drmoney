/** Gera um id local estável e único, sem depender de servidor. */
export function nid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
