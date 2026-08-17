import { rendaTitular } from '@/lib/calculations';
import type { AcertoMes, Item, MonthIndex, Pagador, YearData } from '@/types';

/**
 * peso = participação de p1 na renda do casal naquele mês.
 * fatorP1(item) = quanto do item cabe a p1 pela regra de rateio.
 * pagoP1(item)  = quanto p1 desembolsou de fato; da conta conjunta,
 *                 cada um banca na proporção da própria renda.
 * acerto = pago - devido. Positivo, o outro transfere para p1.
 */
export function pesoRenda(D: YearData, m: MonthIndex): number {
  const r1 = rendaTitular(D, 'p1', m);
  const r2 = rendaTitular(D, 'p2', m);
  const t = r1 + r2;
  return t > 0 ? r1 / t : 0.5;
}

export function fatorP1(item: Pick<Item, 'rateio'>, peso: number): number {
  switch (item.rateio) {
    case 'igual':
      return 0.5;
    case 'p1':
      return 1;
    case 'p2':
      return 0;
    default:
      return peso;
  }
}

const pagoDe = (pg: Pagador, v: number, peso: number): number => (pg === 'p1' ? v : pg === 'p2' ? 0 : v * peso);

export function acertoMes(D: YearData, m: MonthIndex): AcertoMes {
  const peso = pesoRenda(D, m);
  let devidoP1 = 0;
  let pagoP1 = 0;
  let total = 0;
  D.itens.forEach((it) => {
    const v = Number(it.valores[m]) || 0;
    if (!v) return;
    total += v;
    devidoP1 += v * fatorP1(it, peso);
    pagoP1 += pagoDe(it.pagador || 'conjunta', v, peso);
  });
  return {
    peso,
    total,
    devidoP1,
    devidoP2: total - devidoP1,
    pagoP1,
    pagoP2: total - pagoP1,
    acerto: pagoP1 - devidoP1,
    r1: rendaTitular(D, 'p1', m),
    r2: rendaTitular(D, 'p2', m),
  };
}
