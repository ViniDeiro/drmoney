import type { BucketId, Sentido, Status } from '@/types';

/** As quatro funções do dinheiro. A regra muda percentual e rótulo, nunca a espinha. */
export const REFS: Array<{ id: BucketId; nome: string; cor: string; sentido: Sentido; grupos: string[] }> = [
  { id: 'manutencao', nome: 'Manutenção', cor: 'var(--color-manut)', sentido: 'teto', grupos: ['Fixas', 'Variáveis', 'Compromissos'] },
  { id: 'crescimento', nome: 'Crescimento', cor: 'var(--color-cresc)', sentido: 'piso', grupos: ['Aportes'] },
  { id: 'protecao', nome: 'Proteção', cor: 'var(--color-prot)', sentido: 'piso', grupos: ['Reserva'] },
  { id: 'prazer', nome: 'Prazer', cor: 'var(--color-prazer)', sentido: 'teto', grupos: ['Lazer'] },
];

export const refById = (id: BucketId) => REFS.find((r) => r.id === id)!;

export const ROTULO_STATUS: Record<Status, string> = {
  ok: 'na faixa',
  warn: 'atenção',
  alarm: 'fora da faixa',
  idle: 'sem meta',
};
