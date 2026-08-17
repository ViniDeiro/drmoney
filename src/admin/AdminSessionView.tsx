import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { Kpi } from '@/components/ui/Kpi';
import { MESES, MONTH_INDEXES } from '@/constants/months';
import { itensDo, renda, rendaAno, saldoCaixa, saldoProtecao, somaAno } from '@/lib/calculations';
import { fmt, fmt0 } from '@/lib/format';
import { regraDe } from '@/lib/regra';
import type { AppState, Entrada, Item } from '@/types';

function formatarData(ts: number): string {
  return new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function AdminSessionView({ state: S, updatedAt }: { state: AppState; updatedAt: number }) {
  const D = S.anos[S.anoAtivo];
  if (!D) return <p className="p-4 text-muted">Essa sessão não tem dados para o ano ativo ({S.anoAtivo}).</p>;

  const regra = regraDe(S);
  const m = S.mes;

  return (
    <div>
      <Card
        title={S.pessoas.p1.nome}
        right={
          <Eyebrow>
            {S.modo === 'casal' ? `casal com ${S.pessoas.p2.nome}` : 'individual'} · ano {S.anoAtivo} · última atualização {formatarData(updatedAt)}
          </Eyebrow>
        }
      >
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi eyebrow={`Entradas de ${MESES[m - 1]}`} value={fmt(renda(D, m))} />
          <Kpi eyebrow="Entradas do ano" value={fmt0(rendaAno(D))} />
          <Kpi eyebrow={`Caixa em ${MESES[m - 1]}`} value={fmt0(saldoCaixa(D, m, regra))} />
          <Kpi eyebrow="Colchão de proteção" value={fmt0(saldoProtecao(D, m))} sub={S.metaProtecao > 0 ? `meta ${fmt0(S.metaProtecao)}` : undefined} />
        </div>
      </Card>

      <Card title="Entradas" right={<Eyebrow>ano {S.anoAtivo}</Eyebrow>}>
        <MatrizSomenteLeitura linhas={D.entradas} totalLabel="Total de entradas" />
      </Card>

      {regra.map((b) => {
        const itens = itensDo(D, b.id);
        if (itens.length === 0) return null;
        return (
          <Card key={b.id} title={`${b.nome} · ${b.pct}%`} dotColor={b.cor}>
            <MatrizSomenteLeitura linhas={itens} totalLabel={`Total ${b.nome}`} />
          </Card>
        );
      })}
    </div>
  );
}

function MatrizSomenteLeitura({ linhas, totalLabel }: { linhas: Array<Entrada | Item>; totalLabel: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] border-collapse text-[12.5px]">
        <thead>
          <tr>
            <Th left>Descrição</Th>
            {MESES.map((x) => (
              <Th key={x}>{x}</Th>
            ))}
            <Th>Total</Th>
          </tr>
        </thead>
        <tbody>
          {linhas.length === 0 && (
            <tr>
              <td colSpan={14} className="p-4 text-center text-muted">
                Nenhum lançamento.
              </td>
            </tr>
          )}
          {linhas.map((l) => (
            <tr key={l.id} className="border-b border-line2 last:border-b-0">
              <td className="px-2 py-1">{l.desc}</td>
              {MONTH_INDEXES.map((mi) => (
                <Td key={mi}>{fmt0(l.valores[mi] ?? 0)}</Td>
              ))}
              <Td strong>{fmt0(somaAno(l))}</Td>
            </tr>
          ))}
          <tr className="bg-[#FAFBFC] font-semibold">
            <td className="px-2 py-1">{totalLabel}</td>
            {MONTH_INDEXES.map((mi) => (
              <Td key={mi}>{fmt0(linhas.reduce((a, l) => a + (Number(l.valores[mi]) || 0), 0))}</Td>
            ))}
            <Td strong>{fmt0(linhas.reduce((a, l) => a + somaAno(l), 0))}</Td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function Th({ children, left }: { children: ReactNode; left?: boolean }) {
  return (
    <th className={'border-b border-line2 px-2 py-1.5 font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.08em] text-muted2 uppercase ' + (left ? 'text-left' : 'text-right')}>
      {children}
    </th>
  );
}

function Td({ children, strong }: { children: ReactNode; strong?: boolean }) {
  return <td className={'num px-2 py-1 text-right whitespace-nowrap ' + (strong ? 'font-semibold' : '')}>{children}</td>;
}
