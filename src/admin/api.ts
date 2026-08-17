import type { AppState } from '@/types';

export interface ResumoSessao {
  sessionId: string;
  email: string;
  updatedAt: number;
  nome: string;
  anoAtivo: number | null;
  modo: string | null;
  temDados: boolean;
}

export interface DetalheSessao {
  state: AppState;
  updatedAt: number;
}

class NaoAutorizado extends Error {}

async function chamar<T>(url: string, chave: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${chave}` } });
  if (res.status === 401) throw new NaoAutorizado();
  if (!res.ok) throw new Error(`Falha ao buscar ${url}: ${res.status}`);
  return res.json();
}

export async function buscarSessoes(chave: string): Promise<ResumoSessao[]> {
  const data = await chamar<{ sessoes: ResumoSessao[] }>('/api/admin/sessions', chave);
  return data.sessoes;
}

export async function buscarSessao(chave: string, sessionId: string): Promise<DetalheSessao> {
  return chamar<DetalheSessao>(`/api/admin/session?id=${encodeURIComponent(sessionId)}`, chave);
}

export { NaoAutorizado };
