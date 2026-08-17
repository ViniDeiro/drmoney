import { Fragment } from 'react';
import { Card } from '@/components/ui/Card';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { TextInput } from '@/components/fields/TextInput';
import { MoneyInput } from '@/components/fields/MoneyInput';
import { YearChart } from '@/components/tabs/AnoTab/YearChart';
import { MESES, MONTH_INDEXES } from '@/constants/months';
import { itensDo, realizado, renda, rendaAno, saldoCaixa, statusDe } from '@/lib/calculations';
import { fmt0 } from '@/lib/format';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, BucketRef, Entrada, Item, MonthIndex, YearData } from '@/types';

const TH = 'border-b border-line2 px-1.5 py-1.5 text-right font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.08em] text-muted2 uppercase';
const TD_MONO = 'border-b border-line2 px-1.5 py-0.5 text-right font-[family-name:var(--font-data)] text-xs tabular-nums whitespace-nowrap';

export function AnoTab({ S, D, regra, api }: { S: AppState; D: YearData; regra: BucketRef[]; api: DrMoneyApi }) {
  const linhaEdit = (obj: Entrada | Item, isEnt: boolean) => (
    <tr key={obj.id}>
      <td className="matrix-sticky-col border-b border-line2 py-0.5 pr-1.5 pl-1.5 shadow-[1px_0_0_var(--color-line2)]">
        <TextInput
          value={obj.desc}
          onCommit={(x) => (isEnt ? api.editEntrada(obj.id, { desc: x }) : api.editItem(obj.id, { desc: x }))}
        />
      </td>
      {MONTH_INDEXES.map((mi) => (
        <td key={mi} className="border-b border-line2 px-1 py-0.5">
          <MoneyInput
            value={Number(obj.valores[mi]) || 0}
            aria-label={MESES[mi - 1]}
            className="w-[88px] px-1.5 py-1 text-xs"
            onCommit={(x) => {
              const valores = { ...obj.valores, [mi]: x };
              if (isEnt) api.editEntrada(obj.id, { valores });
              else api.editItem(obj.id, { valores });
            }}
          />
        </td>
      ))}
      <td className={TD_MONO}>{fmt0(somaValores(obj))}</td>
    </tr>
  );

  return (
    <div>
      <Card
        title={`Matriz de ${S.anoAtivo}`}
        right={
          <>
            <Eyebrow>edite qualquer célula</Eyebrow>
            <Eyebrow>cores nos totais = leitura da regra ativa</Eyebrow>
          </>
        }
      >
        <div className="overflow-x-auto">
          <table className="min-w-[900px] border-collapse">
            <thead>
              <tr>
                <th className="matrix-sticky-col min-w-[186px] border-b border-line2 px-1.5 py-1.5 text-left font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.08em] text-muted2 uppercase shadow-[1px_0_0_var(--color-line2)]">
                  Linha
                </th>
                {MESES.map((x) => (
                  <th key={x} className={TH}>
                    {x}
                  </th>
                ))}
                <th className={TH}>Ano</th>
              </tr>
            </thead>
            <tbody>
              <GroupRow label="Entradas" span={14} />
              {D.entradas.map((e) => linhaEdit(e, true))}
              <TotalRow label="Total de entradas" cells={MONTH_INDEXES.map((mi) => fmt0(renda(D, mi)))} total={fmt0(rendaAno(D))} />

              {regra.map((b) => {
                const its = itensDo(D, b.id);
                if (!its.length && !b.ativo) return null;
                let tot = 0;
                const celulas = MONTH_INDEXES.map((mi) => {
                  const v = realizado(D, b.id, mi);
                  tot += v;
                  const alvo = (renda(D, mi) * b.pct) / 100;
                  const st = statusDe(b, v, alvo);
                  const cor = st === 'alarm' ? 'var(--color-alarm)' : st === 'warn' ? 'var(--color-warn)' : undefined;
                  return { texto: fmt0(v), cor };
                });
                return (
                  <Fragment key={b.id}>
                    <GroupRow label={`${b.nome} · ${b.pct}%`} span={14} color={b.cor} />
                    {b.grupos.flatMap((g) => itensDo(D, b.id, g).map((it) => linhaEdit(it, false)))}
                    <TotalRow label={`Total ${b.nome}`} cells={celulas} total={fmt0(tot)} />
                  </Fragment>
                );
              })}

              <tr className="bg-[#FAFBFC] font-semibold">
                <td className="matrix-sticky-col border-b-0 bg-[#FAFBFC] py-1.5 pr-1.5 pl-1.5 shadow-[1px_0_0_var(--color-line2)]">Caixa acumulado</td>
                {MONTH_INDEXES.map((mi) => {
                  const c = saldoCaixa(D, mi, regra);
                  return (
                    <td key={mi} className={TD_MONO} style={{ color: c < -0.005 ? 'var(--color-alarm)' : undefined }}>
                      {fmt0(c)}
                    </td>
                  );
                })}
                <td className={TD_MONO}>{fmt0(saldoCaixa(D, 12, regra))}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="p-3.5 text-[12.5px] leading-normal text-muted">
          Os totais mensais mudam de cor quando a alocação sai da faixa: vermelho para desvio maior que 10%, âmbar para desvio de
          até 10%. Em Manutenção e Prazer o limite é teto; em Crescimento e Proteção é piso. A última linha mostra o caixa rolando
          mês a mês, começando pelo saldo transportado do ano anterior.
        </p>
      </Card>

      <Card title="Distribuição mês a mês" right={<Eyebrow>barras = alocação · marca = entradas</Eyebrow>}>
        <YearChart D={D} regra={regra} />
      </Card>
    </div>
  );
}

function somaValores(obj: Entrada | Item): number {
  return MONTH_INDEXES.reduce((a, m: MonthIndex) => a + (Number(obj.valores[m]) || 0), 0);
}

function GroupRow({ label, span, color }: { label: string; span: number; color?: string }) {
  return (
    <tr className="bg-[#F7F9FA]">
      <td
        className="matrix-sticky-col bg-[#F7F9FA] py-1.5 pr-1.5 pl-1.5 font-[family-name:var(--font-data)] text-[10px] tracking-[0.12em] uppercase shadow-[1px_0_0_var(--color-line2)]"
        style={{ color }}
      >
        {label}
      </td>
      <td colSpan={span} />
    </tr>
  );
}

function TotalRow({ label, cells, total }: { label: string; cells: Array<string | { texto: string; cor?: string }>; total: string }) {
  return (
    <tr className="bg-[#FAFBFC] font-semibold">
      <td className="matrix-sticky-col bg-[#FAFBFC] py-1.5 pr-1.5 pl-1.5 shadow-[1px_0_0_var(--color-line2)]">{label}</td>
      {cells.map((c, i) =>
        typeof c === 'string' ? (
          <td key={i} className={TD_MONO}>
            {c}
          </td>
        ) : (
          <td key={i} className={TD_MONO} style={{ color: c.cor }}>
            {c.texto}
          </td>
        ),
      )}
      <td className={TD_MONO}>{total}</td>
    </tr>
  );
}
