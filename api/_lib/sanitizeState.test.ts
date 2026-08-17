import { describe, expect, it } from 'vitest';
import { sanitizeState } from './sanitizeState';

const ESTADO_VALIDO = {
  versao: 2,
  modo: 'individual',
  pessoas: { p1: { nome: 'Ana' }, p2: { nome: 'Pessoa 2' } },
  regra: '60-20-10-10',
  custom: {},
  metaProtecao: 1000,
  anoAtivo: 2026,
  mes: 5,
  anos: {
    2026: {
      caixaInicial: 100,
      protecaoInicial: 200,
      fechado: false,
      entradas: [{ id: 'e1', desc: 'Salário', tipo: 'salario', titular: 'p1', valores: { 1: 5000 } }],
      itens: [{ id: 'i1', bucket: 'manutencao', grupo: 'Fixas', desc: 'Aluguel', teto: 1000, rateio: 'prop', pagador: 'conjunta', valores: { 1: 900 } }],
    },
  },
  historico: [],
};

describe('sanitizeState', () => {
  it('aceita um estado v2 bem formado e preserva os valores', () => {
    const out = sanitizeState(ESTADO_VALIDO);
    expect(out).not.toBeNull();
    expect(out?.pessoas.p1.nome).toBe('Ana');
    expect(out?.anos[2026].entradas[0].valores[1]).toBe(5000);
    expect(out?.anos[2026].itens[0].desc).toBe('Aluguel');
  });

  it('rejeita lixo (null, string, número, objeto sem "anos")', () => {
    expect(sanitizeState(null)).toBeNull();
    expect(sanitizeState('oi')).toBeNull();
    expect(sanitizeState(42)).toBeNull();
    expect(sanitizeState({ foo: 'bar' })).toBeNull();
  });

  it('descarta item com bucket desconhecido em vez de quebrar', () => {
    const payload = {
      ...ESTADO_VALIDO,
      anos: { 2026: { ...ESTADO_VALIDO.anos[2026], itens: [{ id: 'x', bucket: 'inventado', desc: 'y', valores: {} }] } },
    };
    const out = sanitizeState(payload);
    expect(out?.anos[2026].itens).toHaveLength(0);
  });

  it('trunca strings longas e não deixa passar valores não-numéricos em "valores"', () => {
    const payload = {
      ...ESTADO_VALIDO,
      anos: {
        2026: {
          ...ESTADO_VALIDO.anos[2026],
          entradas: [{ id: 'e1', desc: 'x'.repeat(10_000), tipo: 'salario', titular: 'p1', valores: { 1: 'não é número', 2: 500 } }],
        },
      },
    };
    const out = sanitizeState(payload);
    expect(out?.anos[2026].entradas[0].desc.length).toBeLessThanOrEqual(300);
    expect(out?.anos[2026].entradas[0].valores[1]).toBe(0);
    expect(out?.anos[2026].entradas[0].valores[2]).toBe(500);
  });

  it('limita a quantidade de itens e entradas para evitar payloads abusivos', () => {
    const muitosItens = Array.from({ length: 2000 }, (_, i) => ({
      id: `i${i}`,
      bucket: 'manutencao',
      grupo: 'g',
      desc: 'x',
      valores: {},
    }));
    const payload = { ...ESTADO_VALIDO, anos: { 2026: { ...ESTADO_VALIDO.anos[2026], itens: muitosItens } } };
    const out = sanitizeState(payload);
    expect(out?.anos[2026].itens.length).toBeLessThanOrEqual(800);
  });

  it('ignora tentativa de poluição de protótipo via "__proto__" no JSON', () => {
    const malicioso = JSON.parse('{"anoAtivo":2026,"anos":{"2026":{"entradas":[],"itens":[]}},"__proto__":{"poluido":true}}');
    sanitizeState(malicioso);
    expect(({} as Record<string, unknown>).poluido).toBeUndefined();
  });
});
