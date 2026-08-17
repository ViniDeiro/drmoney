import type { Preset } from '@/types';

export const PRESETS: Record<string, Preset> = {
  '60-20-10-10': {
    nome: '60 / 20 / 10 / 10',
    desc: 'Padrão Dr. Money. Fatia larga para viver, um quinto para crescer, e duas fatias iguais para blindar e para gastar sem culpa.',
    b: {
      manutencao: { pct: 60 },
      crescimento: { pct: 20 },
      protecao: { pct: 10 },
      prazer: { pct: 10 },
    },
  },
  '50-30-20': {
    nome: '50 / 30 / 20',
    desc: 'Necessidades, desejos e poupança. Clássica, sem reserva separada — a proteção sai de dentro da poupança.',
    b: {
      manutencao: { pct: 50, label: 'Necessidades' },
      prazer: { pct: 30, label: 'Desejos' },
      crescimento: { pct: 20, label: 'Poupança e investimentos' },
      protecao: { pct: 0 },
    },
  },
  '70-20-10': {
    nome: '70 / 20 / 10',
    desc: 'Custo de vida generoso, poupança firme e uma fatia menor para prazer ou doação.',
    b: {
      manutencao: { pct: 70, label: 'Custo de vida' },
      crescimento: { pct: 20 },
      protecao: { pct: 0 },
      prazer: { pct: 10 },
    },
  },
  '80-20': {
    nome: '80 / 20',
    desc: 'Pague-se primeiro. Separa 20% no dia do recebimento e vive com o resto, sem microgestão.',
    b: {
      manutencao: { pct: 80, label: 'Viver' },
      crescimento: { pct: 20, label: 'Investir primeiro' },
      protecao: { pct: 0 },
      prazer: { pct: 0 },
    },
  },
  '55-15-15-15': {
    nome: '55 / 15 / 15 / 15',
    desc: 'Aperta a manutenção e distribui o ganho entre crescer, blindar e viver bem. Para quem já cortou custo fixo.',
    b: {
      manutencao: { pct: 55 },
      crescimento: { pct: 15 },
      protecao: { pct: 15 },
      prazer: { pct: 15 },
    },
  },
};
