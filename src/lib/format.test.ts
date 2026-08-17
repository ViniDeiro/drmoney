import { describe, expect, it } from 'vitest';
import { fmt, parseNum, pctTxt } from '@/lib/format';

describe('parseNum', () => {
  it('passa números através sem alteração', () => {
    expect(parseNum(100)).toBe(100);
  });

  it('trata vírgula como separador decimal', () => {
    expect(parseNum('1.234,56')).toBeCloseTo(1234.56);
    expect(parseNum('12,5')).toBeCloseTo(12.5);
  });

  it('trata ponto único seguido de 3 dígitos como milhar', () => {
    expect(parseNum('12.000')).toBe(12000);
  });

  it('trata ponto único que não fecha em 3 dígitos como decimal', () => {
    expect(parseNum('12.5')).toBeCloseTo(12.5);
  });

  it('remove múltiplos pontos como separador de milhar', () => {
    expect(parseNum('1.234.567')).toBe(1234567);
  });

  it('retorna 0 para entradas vazias ou inválidas', () => {
    expect(parseNum('')).toBe(0);
    expect(parseNum(null)).toBe(0);
    expect(parseNum(undefined)).toBe(0);
    expect(parseNum('abc')).toBe(0);
  });
});

describe('fmt / pctTxt', () => {
  it('formata moeda em pt-BR', () => {
    expect(fmt(1234.5)).toContain('1.234,50');
  });

  it('trata valores não numéricos como zero', () => {
    expect(fmt(undefined)).toContain('0,00');
  });

  it('formata percentual com no máximo 1 casa decimal', () => {
    expect(pctTxt(33.333)).toBe('33,3%');
  });
});
