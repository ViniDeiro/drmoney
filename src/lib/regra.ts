import { PRESETS } from '@/constants/presets';
import { REFS } from '@/constants/refs';
import type { AppState, BucketRef, YearData } from '@/types';

export function regraDe(S: Pick<AppState, 'regra' | 'custom'>): BucketRef[] {
  const base = S.regra === 'custom' ? S.custom : PRESETS[S.regra]?.b ?? S.custom;
  return REFS.map((r) => {
    const c = base[r.id] || { pct: 0 };
    const pct = Number(c.pct) || 0;
    return {
      id: r.id,
      nome: c.label || r.nome,
      pct,
      cor: r.cor,
      sentido: c.sentido || r.sentido,
      grupos: r.grupos,
      ativo: pct > 0,
    };
  });
}

export const somaPct = (S: Pick<AppState, 'regra' | 'custom'>): number =>
  regraDe(S).reduce((a, b) => a + b.pct, 0);

export const dadosAno = (S: AppState, ano?: number): YearData | null => S.anos[ano ?? S.anoAtivo] ?? null;
