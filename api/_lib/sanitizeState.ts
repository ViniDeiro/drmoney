/**
 * Validação do estado recebido em /api/sync. Deliberadamente independente
 * de path aliases e sem importar nada de src/ — os bundlers de Serverless
 * Function da Vercel processam api/ isoladamente do build do Vite, então
 * este arquivo precisa se bastar sozinho (só imports relativos, sem "@/").
 *
 * Não é uma cópia 1:1 de src/lib/state.ts: aqui só entra estado v2 recém
 * gerado pelo próprio app (não backups antigos v1), então a validação é
 * mais enxuta — sanitiza tipos e tamanhos, não faz migração de formato.
 */

export type MonthValues = Record<number, number>;

export interface SanitizedEntrada {
  id: string;
  desc: string;
  tipo: 'salario' | 'capital' | 'outro';
  titular: 'p1' | 'p2';
  valores: MonthValues;
}

export interface SanitizedItem {
  id: string;
  bucket: 'manutencao' | 'crescimento' | 'protecao' | 'prazer';
  grupo: string;
  desc: string;
  teto: number;
  rateio: 'prop' | 'igual' | 'p1' | 'p2';
  pagador: 'conjunta' | 'p1' | 'p2';
  valores: MonthValues;
}

export interface SanitizedYear {
  caixaInicial: number;
  protecaoInicial: number;
  fechado: boolean;
  entradas: SanitizedEntrada[];
  itens: SanitizedItem[];
}

export interface SanitizedState {
  versao: 2;
  modo: 'individual' | 'casal';
  pessoas: { p1: { nome: string }; p2: { nome: string } };
  regra: string;
  custom: Record<string, unknown>;
  metaProtecao: number;
  anoAtivo: number;
  mes: number;
  anos: Record<number, SanitizedYear>;
  historico: unknown[];
}

const MESES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const BUCKETS = ['manutencao', 'crescimento', 'protecao', 'prazer'];
const MAX_ITENS = 800;
const MAX_ENTRADAS = 200;
const MAX_ANOS = 20;
const MAX_HISTORICO = 100;
const MAX_STR = 300;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const numOr = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strOr = (v: unknown, fallback: string): string => (typeof v === 'string' ? v.slice(0, MAX_STR) : fallback);
const oneOf = <T extends string>(v: unknown, opcoes: readonly T[], fallback: T): T => (opcoes.includes(v as T) ? (v as T) : fallback);

function sanitizeValores(v: unknown): MonthValues {
  const out: MonthValues = {};
  const src = isObj(v) ? v : {};
  for (const m of MESES) {
    const n = src[m];
    out[m] = typeof n === 'number' && Number.isFinite(n) ? n : 0;
  }
  return out;
}

function sanitizeEntrada(e: unknown): SanitizedEntrada | null {
  if (!isObj(e)) return null;
  return {
    id: strOr(e.id, ''),
    desc: strOr(e.desc, 'Entrada'),
    tipo: oneOf(e.tipo, ['salario', 'capital', 'outro'] as const, 'outro'),
    titular: e.titular === 'p2' ? 'p2' : 'p1',
    valores: sanitizeValores(e.valores),
  };
}

function sanitizeItem(i: unknown): SanitizedItem | null {
  if (!isObj(i) || typeof i.bucket !== 'string' || !BUCKETS.includes(i.bucket)) return null;
  return {
    id: strOr(i.id, ''),
    bucket: i.bucket as SanitizedItem['bucket'],
    grupo: strOr(i.grupo, ''),
    desc: strOr(i.desc, 'Linha'),
    teto: numOr(i.teto, 0),
    rateio: oneOf(i.rateio, ['prop', 'igual', 'p1', 'p2'] as const, 'prop'),
    pagador: oneOf(i.pagador, ['conjunta', 'p1', 'p2'] as const, 'conjunta'),
    valores: sanitizeValores(i.valores),
  };
}

function sanitizeAno(a: unknown): SanitizedYear | null {
  if (!isObj(a)) return null;
  return {
    caixaInicial: numOr(a.caixaInicial, 0),
    protecaoInicial: numOr(a.protecaoInicial, 0),
    fechado: a.fechado === true,
    entradas: Array.isArray(a.entradas)
      ? a.entradas
          .map(sanitizeEntrada)
          .filter((e): e is SanitizedEntrada => e !== null)
          .slice(0, MAX_ENTRADAS)
      : [],
    itens: Array.isArray(a.itens)
      ? a.itens
          .map(sanitizeItem)
          .filter((i): i is SanitizedItem => i !== null)
          .slice(0, MAX_ITENS)
      : [],
  };
}

/** Retorna null se o payload não tiver o formato mínimo esperado de um AppState v2. */
export function sanitizeState(o: unknown): SanitizedState | null {
  if (!isObj(o) || !isObj(o.anos)) return null;

  const anos: Record<number, SanitizedYear> = {};
  for (const [anoTxt, dados] of Object.entries(o.anos).slice(0, MAX_ANOS)) {
    const ano = Number(anoTxt);
    const sane = sanitizeAno(dados);
    if (Number.isFinite(ano) && sane) anos[ano] = sane;
  }
  if (Object.keys(anos).length === 0) return null;

  const anoAtivo = Number.isFinite(Number(o.anoAtivo)) && anos[Number(o.anoAtivo)] ? Number(o.anoAtivo) : Number(Object.keys(anos)[0]);
  const pessoas = isObj(o.pessoas) ? o.pessoas : {};

  return {
    versao: 2,
    modo: o.modo === 'casal' ? 'casal' : 'individual',
    pessoas: {
      p1: { nome: strOr(isObj(pessoas.p1) ? pessoas.p1.nome : undefined, 'Pessoa 1') },
      p2: { nome: strOr(isObj(pessoas.p2) ? pessoas.p2.nome : undefined, 'Pessoa 2') },
    },
    regra: strOr(o.regra, '60-20-10-10'),
    custom: isObj(o.custom) ? o.custom : {},
    metaProtecao: numOr(o.metaProtecao, 0),
    anoAtivo,
    mes: Number(o.mes) >= 1 && Number(o.mes) <= 12 ? Number(o.mes) : 1,
    anos,
    historico: Array.isArray(o.historico) ? o.historico.slice(0, MAX_HISTORICO) : [],
  };
}
