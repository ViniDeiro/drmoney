/** Modelo de dados do Dr. Money. Todo o estado é serializável em JSON. */

export type MonthIndex = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
export type MonthValues = Record<MonthIndex, number>;

export type BucketId = 'manutencao' | 'crescimento' | 'protecao' | 'prazer';
export type Sentido = 'teto' | 'piso';
export type Modo = 'individual' | 'casal';
export type Titular = 'p1' | 'p2';
export type NaturezaEntrada = 'salario' | 'capital' | 'outro';
export type Rateio = 'prop' | 'igual' | 'p1' | 'p2';
export type Pagador = 'conjunta' | 'p1' | 'p2';
export type Status = 'ok' | 'warn' | 'alarm' | 'idle';

export interface Pessoa {
  nome: string;
}

export interface Entrada {
  id: string;
  desc: string;
  tipo: NaturezaEntrada;
  titular: Titular;
  valores: MonthValues;
}

export interface Item {
  id: string;
  bucket: BucketId;
  grupo: string;
  desc: string;
  teto: number;
  rateio: Rateio;
  pagador: Pagador;
  valores: MonthValues;
}

export interface YearData {
  caixaInicial: number;
  protecaoInicial: number;
  fechado: boolean;
  entradas: Entrada[];
  itens: Item[];
}

export interface HistoricoEntry {
  ano: number;
  entradas: number;
  alocado: number;
  caixaFinal: number;
  protecaoFinal: number;
  fechadoEm: string;
}

export interface BucketConfig {
  pct: number;
  label?: string;
  sentido?: Sentido;
}

export type BucketConfigMap = Record<BucketId, BucketConfig>;

export interface Preset {
  nome: string;
  desc: string;
  b: BucketConfigMap;
}

export type RegraKey = string;

export interface AppState {
  versao: 2;
  modo: Modo;
  pessoas: { p1: Pessoa; p2: Pessoa };
  regra: RegraKey;
  custom: BucketConfigMap;
  metaProtecao: number;
  anoAtivo: number;
  mes: MonthIndex;
  anos: Record<number, YearData>;
  historico: HistoricoEntry[];
}

/** Uma das quatro funções do dinheiro, já resolvida contra a regra ativa. */
export interface BucketRef {
  id: BucketId;
  nome: string;
  pct: number;
  cor: string;
  sentido: Sentido;
  grupos: string[];
  ativo: boolean;
}

export interface AcertoMes {
  peso: number;
  total: number;
  devidoP1: number;
  devidoP2: number;
  pagoP1: number;
  pagoP2: number;
  acerto: number;
  r1: number;
  r2: number;
}
