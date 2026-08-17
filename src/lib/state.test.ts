import { describe, expect, it } from 'vitest';
import { estadoInicial, migrar } from '@/lib/state';

describe('migrar', () => {
  it('aceita e revalida um estado v2 válido (round-trip via JSON)', () => {
    const original = estadoInicial();
    const roundtrip = migrar(JSON.parse(JSON.stringify(original)));
    expect(roundtrip).not.toBeNull();
    expect(roundtrip?.versao).toBe(2);
    expect(Object.keys(roundtrip?.anos ?? {})).toEqual(Object.keys(original.anos));
  });

  it('migra um backup v1 (ano solto no topo do objeto)', () => {
    const v1 = {
      ano: 2024,
      regra: '50-30-20',
      saldoProtecaoInicial: 500,
      entradas: [{ id: 'e1', desc: 'Salário', tipo: 'salario', valores: { 1: 5000 } }],
      itens: [{ id: 'i1', bucket: 'manutencao', grupo: 'Fixas', desc: 'Aluguel', teto: 1000, valores: { 1: 900 } }],
    };
    const migrado = migrar(v1);
    expect(migrado).not.toBeNull();
    expect(migrado?.anoAtivo).toBe(2024);
    expect(migrado?.anos[2024].protecaoInicial).toBe(500);
    expect(migrado?.anos[2024].entradas[0].desc).toBe('Salário');
  });

  it('rejeita lixo que não corresponde a nenhum formato conhecido', () => {
    expect(migrar(null)).toBeNull();
    expect(migrar('string qualquer')).toBeNull();
    expect(migrar(42)).toBeNull();
    expect(migrar({ foo: 'bar' })).toBeNull();
  });

  it('descarta itens com bucket desconhecido em vez de quebrar', () => {
    const v1 = {
      ano: 2024,
      entradas: [],
      itens: [
        { id: 'i1', bucket: 'manutencao', grupo: 'g', desc: 'ok', valores: {} },
        { id: 'i2', bucket: 'inexistente', grupo: 'g', desc: 'ruim', valores: {} },
      ],
    };
    const migrado = migrar(v1);
    expect(migrado?.anos[2024].itens).toHaveLength(1);
    expect(migrado?.anos[2024].itens[0].id).toBe('i1');
  });

  it('nunca deixa "__proto__" injetado num JSON importado poluir o protótipo', () => {
    const malicioso = JSON.parse('{"ano":2024,"entradas":[],"itens":[],"__proto__":{"poluido":true}}');
    migrar(malicioso);
    expect(({} as Record<string, unknown>).poluido).toBeUndefined();
  });
});
