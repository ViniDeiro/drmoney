import { MESES, MONTH_INDEXES } from '@/constants/months';
import { PRESETS } from '@/constants/presets';
import { itensDo, somaAno } from '@/lib/calculations';
import { dadosAno, regraDe } from '@/lib/regra';
import type { AppState } from '@/types';

const q = (s: unknown): string => `"${String(s).replace(/"/g, '""')}"`;
const n = (v: unknown): string => String(Number(v) || 0).replace('.', ',');

export function gerarCsv(S: AppState): string {
  const D = dadosAno(S);
  if (!D) return '';
  const regra = regraDe(S);
  const L: string[] = [];

  L.push([q('PLANEJAMENTO FINANCEIRO ' + S.anoAtivo), q('REGRA ' + (S.regra === 'custom' ? 'PERSONALIZADA' : PRESETS[S.regra]?.nome ?? S.regra))].join(';'));
  L.push([q('Saldo em caixa inicial'), n(D.caixaInicial), q('Colchão inicial'), n(D.protecaoInicial)].join(';'));
  L.push('');
  L.push(['Função', 'Grupo', 'Descrição', 'Valor Máximo', 'Rateio', 'Pagador', ...MESES, 'Total'].map(q).join(';'));

  regra.forEach((b) => {
    b.grupos.forEach((g) => {
      itensDo(D, b.id, g).forEach((it) => {
        L.push(
          [
            q(`${b.nome} ${b.pct}%`),
            q(g),
            q(it.desc),
            n(it.teto),
            q(it.rateio),
            q(it.pagador),
            ...MONTH_INDEXES.map((m) => n(it.valores[m])),
            n(somaAno(it)),
          ].join(';'),
        );
      });
    });
  });

  L.push('');
  L.push(['Entradas', 'Natureza', 'Titular', '', '', '', ...MESES, 'Total'].map(q).join(';'));
  D.entradas.forEach((e) => {
    L.push(
      [
        q(e.desc),
        q(e.tipo),
        q(e.titular === 'p2' ? S.pessoas.p2.nome : S.pessoas.p1.nome),
        '',
        '',
        '',
        ...MONTH_INDEXES.map((m) => n(e.valores[m])),
        n(somaAno(e)),
      ].join(';'),
    );
  });

  return '﻿' + L.join('\r\n');
}
