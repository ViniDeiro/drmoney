import { describe, expect, it } from 'vitest';
import { REFS } from '@/constants/refs';
import { alocadoMes, mediaManutencao, realizado, renda, saldoCaixa, saldoProtecao, somaAno, statusDe, zeros } from '@/lib/calculations';
import type { Entrada, Item, YearData } from '@/types';

function entrada(desc: string, valores: Partial<Record<number, number>>): Entrada {
  return { id: desc, desc, tipo: 'salario', titular: 'p1', valores: { ...zeros(), ...valores } };
}

function item(bucket: Item['bucket'], desc: string, valores: Partial<Record<number, number>>): Item {
  return { id: desc, bucket, grupo: 'g', desc, teto: 0, rateio: 'prop', pagador: 'conjunta', valores: { ...zeros(), ...valores } };
}

function ano(overrides: Partial<YearData> = {}): YearData {
  return { caixaInicial: 0, protecaoInicial: 0, fechado: false, entradas: [], itens: [], ...overrides };
}

describe('somaAno / renda / realizado', () => {
  it('soma os 12 meses de um lançamento', () => {
    const e = entrada('Salário', { 1: 1000, 2: 1000, 6: 500 });
    expect(somaAno(e)).toBe(2500);
  });

  it('renda soma todas as entradas de um mês', () => {
    const D = ano({ entradas: [entrada('A', { 1: 100 }), entrada('B', { 1: 50 })] });
    expect(renda(D, 1)).toBe(150);
  });

  it('realizado soma apenas os itens do bucket informado', () => {
    const D = ano({
      itens: [item('manutencao', 'Aluguel', { 1: 1000 }), item('crescimento', 'Renda fixa', { 1: 200 })],
    });
    expect(realizado(D, 'manutencao', 1)).toBe(1000);
    expect(realizado(D, 'crescimento', 1)).toBe(200);
  });
});

describe('saldoCaixa', () => {
  it('acumula caixa inicial + (renda - alocado) mês a mês', () => {
    const D = ano({
      caixaInicial: 100,
      entradas: [entrada('Salário', { 1: 1000, 2: 1000 })],
      itens: [item('manutencao', 'Aluguel', { 1: 600, 2: 600 })],
    });
    // mês 1: 100 + (1000 - 600) = 500
    expect(saldoCaixa(D, 1, REFS)).toBe(500);
    // mês 2: 500 + (1000 - 600) = 900
    expect(saldoCaixa(D, 2, REFS)).toBe(900);
  });

  it('fica negativo quando se aloca mais do que entra', () => {
    const D = ano({
      entradas: [entrada('Salário', { 1: 500 })],
      itens: [item('manutencao', 'Aluguel', { 1: 800 })],
    });
    expect(saldoCaixa(D, 1, REFS)).toBe(-300);
  });
});

describe('saldoProtecao', () => {
  it('acumula o colchão inicial com os aportes de proteção', () => {
    const D = ano({
      protecaoInicial: 1000,
      itens: [item('protecao', 'Reserva', { 1: 200, 2: 300 })],
    });
    expect(saldoProtecao(D, 2)).toBe(1500);
  });
});

describe('alocadoMes', () => {
  it('soma os quatro buckets no mês', () => {
    const D = ano({
      itens: [
        item('manutencao', 'A', { 1: 100 }),
        item('crescimento', 'B', { 1: 50 }),
        item('protecao', 'C', { 1: 25 }),
        item('prazer', 'D', { 1: 25 }),
      ],
    });
    expect(alocadoMes(D, REFS, 1)).toBe(200);
  });
});

describe('mediaManutencao', () => {
  it('calcula a média só dos meses com valor lançado', () => {
    const D = ano({ itens: [item('manutencao', 'Aluguel', { 1: 1000, 2: 2000 })] });
    // meses 3-12 ficam em 0 e são ignorados; só jan e fev contam
    expect(mediaManutencao(D)).toBe(1500);
  });

  it('retorna 0 quando não há nenhum lançamento', () => {
    expect(mediaManutencao(ano())).toBe(0);
  });
});

describe('statusDe', () => {
  it('bucket tipo teto: ok até 100%, warn até 110%, alarm acima', () => {
    const b = { ativo: true, sentido: 'teto' as const };
    expect(statusDe(b, 100, 100)).toBe('ok');
    expect(statusDe(b, 105, 100)).toBe('warn');
    expect(statusDe(b, 120, 100)).toBe('alarm');
  });

  it('bucket tipo piso: ok a partir de 100%, warn a partir de 80%, alarm abaixo', () => {
    const b = { ativo: true, sentido: 'piso' as const };
    expect(statusDe(b, 100, 100)).toBe('ok');
    expect(statusDe(b, 85, 100)).toBe('warn');
    expect(statusDe(b, 50, 100)).toBe('alarm');
  });

  it('bucket desligado (0%) sinaliza alarme se ainda assim tiver gasto', () => {
    const b = { ativo: false, sentido: 'teto' as const };
    expect(statusDe(b, 50, 0)).toBe('alarm');
    expect(statusDe(b, 0, 0)).toBe('idle');
  });
});
