import { Channel } from '@/components/monitor/Channel';
import { Kpi } from '@/components/ui/Kpi';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { MESES, MESES_LONG } from '@/constants/months';
import { acertoMes } from '@/lib/couple';
import { alocadoMes, realizado, renda, saldoCaixa, saldoProtecao } from '@/lib/calculations';
import { fmt, fmt0, pctTxt } from '@/lib/format';
import type { AppState, BucketRef, YearData } from '@/types';

export function Monitor({ S, D, regra }: { S: AppState; D: YearData; regra: BucketRef[] }) {
  const m = S.mes;
  const R = renda(D, m);
  const totalAlocado = alocadoMes(D, regra, m);
  const naoAlocado = R - totalAlocado;
  const poupanca = realizado(D, 'crescimento', m) + realizado(D, 'protecao', m);
  const taxa = R > 0 ? (poupanca / R) * 100 : 0;
  const sp = saldoProtecao(D, m);
  const meta = Number(S.metaProtecao) || 0;
  const caixa = saldoCaixa(D, m, regra);
  const ac = S.modo === 'casal' ? acertoMes(D, m) : null;

  return (
    <section className="bg-ink pb-5.5">
      <div className="mx-auto max-w-[1180px] px-4">
        <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
          {regra.map((b) => (
            <Channel key={b.id} D={D} bucket={b} real={realizado(D, b.id, m)} alvo={(R * b.pct) / 100} />
          ))}
        </div>

        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Kpi eyebrow={`Entradas de ${MESES_LONG[m - 1]}`} value={fmt(R)} sub={`${D.entradas.length} fonte(s) lançada(s)`} />
          <MonitorTile
            eyebrow="Não alocado"
            value={fmt(naoAlocado)}
            sub={naoAlocado < -0.005 ? 'lançou mais do que entrou' : 'ainda sem destino nas funções'}
            alert={naoAlocado < -0.005}
          />
          <MonitorTile eyebrow="Taxa de poupança" value={pctTxt(taxa)} sub="crescimento + proteção sobre a renda" />
          <MonitorTile
            eyebrow="Colchão acumulado"
            value={fmt0(sp)}
            sub={meta > 0 ? `${pctTxt(Math.min((sp / meta) * 100, 100))} da meta de ${fmt0(meta)}` : 'sem meta definida'}
          />
          <MonitorTile eyebrow={`Caixa em ${MESES[m - 1]}`} value={fmt0(caixa)} sub="saldo inicial + entradas − alocado" alert={caixa < -0.005} />
          {ac && (
            <MonitorTile
              eyebrow="Acerto do mês"
              value={fmt0(Math.abs(ac.acerto))}
              sub={
                Math.abs(ac.acerto) < 0.01
                  ? 'contas equilibradas'
                  : ac.acerto > 0
                    ? `${S.pessoas.p2.nome} → ${S.pessoas.p1.nome}`
                    : `${S.pessoas.p1.nome} → ${S.pessoas.p2.nome}`
              }
            />
          )}
        </div>
      </div>
    </section>
  );
}

function MonitorTile({ eyebrow, value, sub, alert = false }: { eyebrow: string; value: string; sub: string; alert?: boolean }) {
  return (
    <div className="rounded-[10px] border border-[#223140] bg-[#131E29] px-3 py-2.5">
      <Eyebrow className="text-[#6C818E]">{eyebrow}</Eyebrow>
      <div className="mt-0.5 font-[family-name:var(--font-data)] text-[17px] tracking-tight tabular-nums text-[#EAF1F4]" style={{ color: alert ? '#F79385' : undefined }}>
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-[#7E93A0]">{sub}</div>
    </div>
  );
}
