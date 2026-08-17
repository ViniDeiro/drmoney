import { describe, expect, it } from 'vitest';
import { zeros } from '@/lib/calculations';
import { acertoMes, fatorP1, pesoRenda } from '@/lib/couple';
import type { Entrada, Item, YearData } from '@/types';

function entrada(desc: string, titular: 'p1' | 'p2', valores: Partial<Record<number, number>>): Entrada {
  return { id: desc, desc, tipo: 'salario', titular, valores: { ...zeros(), ...valores } };
}

function item(desc: string, rateio: Item['rateio'], pagador: Item['pagador'], valores: Partial<Record<number, number>>): Item {
  return { id: desc, bucket: 'manutencao', grupo: 'g', desc, teto: 0, rateio, pagador, valores: { ...zeros(), ...valores } };
}

function ano(overrides: Partial<YearData> = {}): YearData {
  return { caixaInicial: 0, protecaoInicial: 0, fechado: false, entradas: [], itens: [], ...overrides };
}

describe('pesoRenda', () => {
  it('divide 50/50 quando não há renda lançada', () => {
    expect(pesoRenda(ano(), 1)).toBe(0.5);
  });

  it('reflete a proporção de renda de cada titular', () => {
    const D = ano({ entradas: [entrada('A', 'p1', { 1: 3000 }), entrada('B', 'p2', { 1: 1000 })] });
    expect(pesoRenda(D, 1)).toBeCloseTo(0.75);
  });
});

describe('fatorP1', () => {
  it('resolve cada modo de rateio', () => {
    expect(fatorP1({ rateio: 'igual' }, 0.75)).toBe(0.5);
    expect(fatorP1({ rateio: 'p1' }, 0.75)).toBe(1);
    expect(fatorP1({ rateio: 'p2' }, 0.75)).toBe(0);
    expect(fatorP1({ rateio: 'prop' }, 0.75)).toBe(0.75);
  });
});

describe('acertoMes', () => {
  it('não gera acerto quando a conta conjunta paga tudo com rateio proporcional', () => {
    const D = ano({
      entradas: [entrada('A', 'p1', { 1: 3000 }), entrada('B', 'p2', { 1: 1000 })],
      itens: [item('Aluguel', 'prop', 'conjunta', { 1: 800 })],
    });
    const ac = acertoMes(D, 1);
    expect(ac.acerto).toBeCloseTo(0);
  });

  it('gera acerto positivo quando p1 paga sozinho uma despesa rateada proporcionalmente', () => {
    const D = ano({
      entradas: [entrada('A', 'p1', { 1: 3000 }), entrada('B', 'p2', { 1: 1000 })],
      itens: [item('Mercado', 'prop', 'p1', { 1: 400 })],
    });
    const ac = acertoMes(D, 1);
    // p1 devia 75% (300) mas pagou 400 -> p2 deve transferir 100 para p1
    expect(ac.acerto).toBeCloseTo(100);
  });

  it('meio a meio ignora a proporção de renda', () => {
    const D = ano({
      entradas: [entrada('A', 'p1', { 1: 3000 }), entrada('B', 'p2', { 1: 1000 })],
      itens: [item('Streaming', 'igual', 'p2', { 1: 100 })],
    });
    const ac = acertoMes(D, 1);
    // devido p1 = 50 (metade), pago p1 = 0 -> acerto = -50 (p1 deve a p2)
    expect(ac.acerto).toBeCloseTo(-50);
  });
});
