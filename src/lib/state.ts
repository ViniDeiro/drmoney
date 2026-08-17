import { PRESETS } from '@/constants/presets';
import { SEED_ENTRADAS, SEED_ITENS } from '@/constants/seed';
import { zeros } from '@/lib/calculations';
import { nid } from '@/lib/id';
import type { AppState, Entrada, Item, MonthValues, YearData } from '@/types';

export function anoVazio(): YearData {
  return {
    caixaInicial: 0,
    protecaoInicial: 0,
    fechado: false,
    entradas: SEED_ENTRADAS.map(([desc, tipo]) => ({ id: nid(), desc, tipo, titular: 'p1', valores: zeros() })),
    itens: SEED_ITENS.map(([bucket, grupo, desc]) => ({
      id: nid(),
      bucket,
      grupo,
      desc,
      teto: 0,
      rateio: 'prop',
      pagador: 'conjunta',
      valores: zeros(),
    })),
  };
}

export function estadoInicial(): AppState {
  const hoje = new Date();
  const ano = hoje.getFullYear() < 2026 ? 2026 : hoje.getFullYear();
  return {
    versao: 2,
    modo: 'individual',
    pessoas: { p1: { nome: 'Pessoa 1' }, p2: { nome: 'Pessoa 2' } },
    regra: '60-20-10-10',
    custom: { manutencao: { pct: 60 }, crescimento: { pct: 20 }, protecao: { pct: 10 }, prazer: { pct: 10 } },
    metaProtecao: 360000,
    anoAtivo: ano,
    mes: (hoje.getMonth() + 1) as AppState['mes'],
    anos: { [ano]: anoVazio() },
    historico: [],
  };
}

/* ---- validação defensiva de dados desconhecidos (import de backup / storage) ---- */

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numOr = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strOr = (v: unknown, fallback: string): string => (typeof v === 'string' ? v : fallback);

function sanitizeValores(v: unknown): MonthValues {
  const base = zeros();
  if (!isObj(v)) return base;
  for (const m of Object.keys(base)) {
    const n = (v as Record<string, unknown>)[m];
    if (typeof n === 'number' && Number.isFinite(n)) base[m as unknown as keyof MonthValues] = n;
  }
  return base;
}

function sanitizeEntrada(e: unknown): Entrada | null {
  if (!isObj(e)) return null;
  const tipo = e.tipo === 'salario' || e.tipo === 'capital' || e.tipo === 'outro' ? e.tipo : 'outro';
  const titular = e.titular === 'p2' ? 'p2' : 'p1';
  return {
    id: strOr(e.id, nid()),
    desc: strOr(e.desc, 'Entrada'),
    tipo,
    titular,
    valores: sanitizeValores(e.valores),
  };
}

function sanitizeItem(i: unknown): Item | null {
  if (!isObj(i)) return null;
  const bucketsValidos = ['manutencao', 'crescimento', 'protecao', 'prazer'];
  const bucket = typeof i.bucket === 'string' && bucketsValidos.includes(i.bucket) ? (i.bucket as Item['bucket']) : null;
  if (!bucket) return null;
  const rateio = ['prop', 'igual', 'p1', 'p2'].includes(i.rateio as string) ? (i.rateio as Item['rateio']) : 'prop';
  const pagador = ['conjunta', 'p1', 'p2'].includes(i.pagador as string) ? (i.pagador as Item['pagador']) : 'conjunta';
  return {
    id: strOr(i.id, nid()),
    bucket,
    grupo: strOr(i.grupo, ''),
    desc: strOr(i.desc, 'Linha'),
    teto: numOr(i.teto, 0),
    rateio,
    pagador,
    valores: sanitizeValores(i.valores),
  };
}

function sanitizeAno(a: unknown): YearData | null {
  if (!isObj(a)) return null;
  const entradas = Array.isArray(a.entradas) ? a.entradas.map(sanitizeEntrada).filter((e): e is Entrada => e !== null) : [];
  const itens = Array.isArray(a.itens) ? a.itens.map(sanitizeItem).filter((i): i is Item => i !== null) : [];
  return {
    caixaInicial: numOr(a.caixaInicial, 0),
    protecaoInicial: numOr(a.protecaoInicial, 0),
    fechado: a.fechado === true,
    entradas,
    itens,
  };
}

/** Migra e valida qualquer JSON desconhecido (localStorage ou backup importado pelo usuário). */
export function migrar(o: unknown): AppState | null {
  if (!isObj(o)) return null;

  if (o.versao === 2 && isObj(o.anos)) {
    const base = estadoInicial();
    const anos: AppState['anos'] = {};
    for (const [ano, dados] of Object.entries(o.anos)) {
      const anoNum = Number(ano);
      const sane = sanitizeAno(dados);
      if (Number.isFinite(anoNum) && sane) anos[anoNum] = sane;
    }
    if (Object.keys(anos).length === 0) return null;
    const anoAtivo = Number.isFinite(Number(o.anoAtivo)) && anos[Number(o.anoAtivo)] ? Number(o.anoAtivo) : Number(Object.keys(anos)[0]);
    return {
      versao: 2,
      modo: o.modo === 'casal' ? 'casal' : 'individual',
      pessoas: {
        p1: { nome: strOr(isObj(o.pessoas) ? (o.pessoas.p1 as Record<string, unknown> | undefined)?.nome : undefined, 'Pessoa 1') },
        p2: { nome: strOr(isObj(o.pessoas) ? (o.pessoas.p2 as Record<string, unknown> | undefined)?.nome : undefined, 'Pessoa 2') },
      },
      regra: typeof o.regra === 'string' ? o.regra : base.regra,
      custom: isObj(o.custom) ? (o.custom as AppState['custom']) : base.custom,
      metaProtecao: numOr(o.metaProtecao, base.metaProtecao),
      anoAtivo,
      mes: (Number(o.mes) >= 1 && Number(o.mes) <= 12 ? Number(o.mes) : base.mes) as AppState['mes'],
      anos,
      historico: Array.isArray(o.historico) ? (o.historico as AppState['historico']) : [],
    };
  }

  // Backup da v1: um único ano solto no topo do objeto.
  if (Array.isArray(o.itens) && Array.isArray(o.entradas)) {
    const base = estadoInicial();
    const ano = Number(o.ano) || base.anoAtivo;
    const sane = sanitizeAno({ ...o, caixaInicial: 0, protecaoInicial: o.saldoProtecaoInicial });
    if (!sane) return null;
    return {
      ...base,
      regra: typeof o.regra === 'string' ? o.regra : base.regra,
      custom: isObj(o.custom) ? (o.custom as AppState['custom']) : base.custom,
      metaProtecao: numOr(o.metaProtecao, base.metaProtecao),
      anoAtivo: ano,
      mes: (Number(o.mes) >= 1 && Number(o.mes) <= 12 ? Number(o.mes) : base.mes) as AppState['mes'],
      anos: { [ano]: sane },
      historico: [],
    };
  }

  return null;
}

export const PRESET_KEYS = Object.keys(PRESETS);
