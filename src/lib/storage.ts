import { migrar } from '@/lib/state';
import type { AppState } from '@/types';

const CHAVE = 'drmoney:v2';
const CHAVE_V1 = 'drmoney:v1';

export type StorageMode = 'este navegador' | 'memória — exporte o backup antes de fechar';

/**
 * Persistência local. Guarda tudo em localStorage; se o navegador bloquear
 * (modo privado, quota cheia), cai para memória e avisa o usuário a exportar.
 * Nenhum dado sai do dispositivo.
 */
class LocalStore {
  modo: StorageMode = 'este navegador';
  private mem: AppState | null = null;

  carregar(): AppState | null {
    try {
      const raw = window.localStorage.getItem(CHAVE) ?? window.localStorage.getItem(CHAVE_V1);
      this.modo = 'este navegador';
      if (!raw) return null;
      return migrar(JSON.parse(raw));
    } catch {
      this.modo = 'memória — exporte o backup antes de fechar';
      return this.mem;
    }
  }

  salvar(S: AppState): void {
    this.mem = S;
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(S));
      this.modo = 'este navegador';
    } catch {
      this.modo = 'memória — exporte o backup antes de fechar';
    }
  }
}

export const Store = new LocalStore();
