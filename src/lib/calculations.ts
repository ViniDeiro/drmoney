import { MONTH_INDEXES } from '@/constants/months';
import type { BucketId, BucketRef, Item, MonthIndex, MonthValues, Status, Titular, YearData } from '@/types';

export const zeros = (): MonthValues =>
  Object.fromEntries(MONTH_INDEXES.map((m) => [m, 0])) as MonthValues;

interface ComValores {
  valores: MonthValues;
}

export const somaMes = (arr: ComValores[], m: MonthIndex): number =>
  arr.reduce((a, it) => a + (Number(it.valores[m]) || 0), 0);

export const somaAno = (obj: ComValores): number =>
  MONTH_INDEXES.reduce((a, m) => a + (Number(obj.valores[m]) || 0), 0);

export const itensDo = (D: YearData, bucket: BucketId, grupo?: string): Item[] =>
  D.itens.filter((i) => i.bucket === bucket && (!grupo || i.grupo === grupo));

export const renda = (D: YearData, m: MonthIndex): number => somaMes(D.entradas, m);

export const rendaTitular = (D: YearData, quem: Titular, m: MonthIndex): number =>
  somaMes(
    D.entradas.filter((e) => (e.titular || 'p1') === quem),
    m,
  );

export const rendaAno = (D: YearData): number => MONTH_INDEXES.reduce((t, m) => t + renda(D, m), 0);

export const realizado = (D: YearData, bucket: BucketId, m: MonthIndex): number => somaMes(itensDo(D, bucket), m);

export const alocadoMes = (D: YearData, refs: Pick<BucketRef, 'id'>[], m: MonthIndex): number =>
  refs.reduce((a, r) => a + realizado(D, r.id, m), 0);

export const alocadoAno = (D: YearData, refs: Pick<BucketRef, 'id'>[]): number =>
  MONTH_INDEXES.reduce((t, m) => t + alocadoMes(D, refs, m), 0);

export function statusDe(b: Pick<BucketRef, 'ativo' | 'sentido'>, real: number, alvo: number): Status {
  if (!b.ativo) return alvo === 0 && real > 0 ? 'alarm' : 'idle';
  if (alvo <= 0) return real > 0 ? 'alarm' : 'idle';
  const r = real / alvo;
  if (b.sentido === 'teto') return r <= 1.0 ? 'ok' : r <= 1.1 ? 'warn' : 'alarm';
  return r >= 1.0 ? 'ok' : r >= 0.8 ? 'warn' : 'alarm';
}

export function saldoProtecao(D: YearData, ateMes: MonthIndex): number {
  let t = Number(D.protecaoInicial) || 0;
  for (let m = 1; m <= ateMes; m++) t += realizado(D, 'protecao', m as MonthIndex);
  return t;
}

export function saldoCaixa(D: YearData, ateMes: MonthIndex, refs: Pick<BucketRef, 'id'>[]): number {
  let t = Number(D.caixaInicial) || 0;
  for (let m = 1; m <= ateMes; m++) t += renda(D, m as MonthIndex) - alocadoMes(D, refs, m as MonthIndex);
  return t;
}

export function mediaManutencao(D: YearData): number {
  let t = 0;
  let n = 0;
  for (const m of MONTH_INDEXES) {
    const v = realizado(D, 'manutencao', m);
    if (v > 0) {
      t += v;
      n++;
    }
  }
  return n ? t / n : 0;
}
