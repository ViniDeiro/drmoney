import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { TextInput } from '@/components/fields/TextInput';
import { MESES_LONG } from '@/constants/months';
import { itensDo, somaMes } from '@/lib/calculations';
import { acertoMes, fatorP1 } from '@/lib/couple';
import { fmt, pctTxt } from '@/lib/format';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, BucketRef, Titular, YearData } from '@/types';

export function CasalTab({ S, D, regra, api }: { S: AppState; D: YearData; regra: BucketRef[]; api: DrMoneyApi }) {
  const m = S.mes;
  const ac = acertoMes(D, m);
  const nome1 = S.pessoas.p1.nome;
  const nome2 = S.pessoas.p2.nome;
  const semRenda = ac.r1 + ac.r2 === 0;

  const painel = (quem: Titular) => {
    const nome = quem === 'p1' ? nome1 : nome2;
    const rendaP = quem === 'p1' ? ac.r1 : ac.r2;
    const part = quem === 'p1' ? ac.peso : 1 - ac.peso;
    const devido = quem === 'p1' ? ac.devidoP1 : ac.devidoP2;
    const pago = quem === 'p1' ? ac.pagoP1 : ac.pagoP2;
    const sobra = rendaP - devido;
    return (
      <div className="rounded-[10px] border border-line p-3.5">
        <h4 className="m-0 mb-0.5 font-[family-name:var(--font-display)] text-base">{nome}</h4>
        <Eyebrow>{semRenda ? 'sem renda lançada' : `${pctTxt(part * 100)} da renda do casal`}</Eyebrow>
        <div className="mt-2">
          <Linha label="Renda do mês" value={fmt(rendaP)} />
          <Linha label="Cota das despesas" value={fmt(devido)} />
          <Linha label="Desembolsou" value={fmt(pago)} />
          <Linha label="Sobra depois da cota" value={fmt(sobra)} alert={sobra < -0.005} last />
        </div>
      </div>
    );
  };

  return (
    <div>
      <Card
        title={`Divisão de ${MESES_LONG[m - 1]}`}
        right={
          <div className="flex items-center gap-2">
            <TextInput
              value={nome1}
              onCommit={(x) => api.setPessoa('p1', x || 'Pessoa 1')}
              aria-label="Nome da primeira pessoa"
              className="w-[130px] rounded-lg border border-line px-2 py-1.5"
            />
            <TextInput
              value={nome2}
              onCommit={(x) => api.setPessoa('p2', x || 'Pessoa 2')}
              aria-label="Nome da segunda pessoa"
              className="w-[130px] rounded-lg border border-line px-2 py-1.5"
            />
          </div>
        }
      >
        <div className="grid grid-cols-1 gap-3 p-3.5 md:grid-cols-2">
          {painel('p1')}
          {painel('p2')}
        </div>
        <div className="mx-3.5 mb-3.5 rounded-[10px] border border-line bg-[#FAFBFC] p-3.5">
          <Eyebrow>Acerto do mês</Eyebrow>
          {Math.abs(ac.acerto) < 0.01 ? (
            <div>
              <div className="mt-1 font-[family-name:var(--font-data)] text-2xl tracking-tight">Contas equilibradas</div>
              <div className="mt-1 text-[12.5px] text-muted">Cada um desembolsou exatamente a própria cota. Nada a transferir.</div>
            </div>
          ) : (
            <div>
              <div className="mt-1 font-[family-name:var(--font-data)] text-2xl tracking-tight">{fmt(Math.abs(ac.acerto))}</div>
              <div className="mt-1 text-[13.5px]">
                <strong>{ac.acerto > 0 ? nome2 : nome1}</strong> transfere para <strong>{ac.acerto > 0 ? nome1 : nome2}</strong> para
                fechar o mês.
              </div>
              <div className="mt-1 text-[12.5px] text-muted">
                Diferença entre o que cada um pagou e a cota que cabia a cada um pela regra de rateio de cada linha.
              </div>
            </div>
          )}
        </div>
        <p className="p-3.5 pt-0 text-[12.5px] leading-normal text-muted">
          No rateio <strong>proporcional</strong>, quem ganha mais banca uma fatia maior da mesma despesa — hoje {pctTxt(ac.peso * 100)}{' '}
          para {nome1} e {pctTxt((1 - ac.peso) * 100)} para {nome2}. Contas pagas pela <strong>conta conjunta</strong> seguem essa mesma
          proporção, então não geram acerto quando o rateio também é proporcional. Você troca rateio e pagador linha a linha na aba
          Lançamentos.
        </p>
      </Card>

      <Card title="Cota por função" right={<Eyebrow>{MESES_LONG[m - 1]}</Eyebrow>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse">
            <thead>
              <tr>
                <ThLeft>Função</ThLeft>
                <ThRight>Total</ThRight>
                <ThRight>{nome1}</ThRight>
                <ThRight>{nome2}</ThRight>
              </tr>
            </thead>
            <tbody>
              {regra.map((b) => {
                const its = itensDo(D, b.id);
                const total = somaMes(its, m);
                let d1 = 0;
                its.forEach((it) => {
                  d1 += (Number(it.valores[m]) || 0) * fatorP1(it, ac.peso);
                });
                return (
                  <tr key={b.id} className="border-b border-line2 last:border-b-0">
                    <td className="px-2.5 py-1.5">
                      <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: b.cor }} />
                      {b.nome}
                    </td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt(total)}</td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt(d1)}</td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt(total - d1)}</td>
                  </tr>
                );
              })}
              <tr className="bg-[#FAFBFC] font-semibold">
                <td className="px-2.5 py-1.5">Total</td>
                <td className="num px-2.5 py-1.5 text-right">{fmt(ac.total)}</td>
                <td className="num px-2.5 py-1.5 text-right">{fmt(ac.devidoP1)}</td>
                <td className="num px-2.5 py-1.5 text-right">{fmt(ac.devidoP2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function Linha({ label, value, alert = false, last = false }: { label: string; value: string; alert?: boolean; last?: boolean }) {
  return (
    <div className={'flex justify-between gap-2.5 py-1.5 text-[13px] ' + (last ? '' : 'border-b border-line2')}>
      <span>{label}</span>
      <b className="num font-semibold" style={{ color: alert ? 'var(--color-alarm)' : undefined }}>
        {value}
      </b>
    </div>
  );
}

function ThLeft({ children }: { children: ReactNode }) {
  return <th className="border-b border-line2 px-2.5 py-1.5 text-left font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase">{children}</th>;
}
function ThRight({ children }: { children: ReactNode }) {
  return <th className="border-b border-line2 px-2.5 py-1.5 text-right font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase">{children}</th>;
}
