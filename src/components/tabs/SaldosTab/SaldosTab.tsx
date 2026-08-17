import { Card } from '@/components/ui/Card';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { Kpi } from '@/components/ui/Kpi';
import { ArmedButton } from '@/components/fields/ArmedButton';
import { MoneyInput } from '@/components/fields/MoneyInput';
import { BTN } from '@/components/ui/styles';
import { MESES, MONTH_INDEXES } from '@/constants/months';
import { alocadoAno, mediaManutencao, realizado, rendaAno, saldoCaixa, saldoProtecao } from '@/lib/calculations';
import { fmt0, pctTxt } from '@/lib/format';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, BucketRef, YearData } from '@/types';

export function SaldosTab({ S, D, regra, api }: { S: AppState; D: YearData; regra: BucketRef[]; api: DrMoneyApi }) {
  const meta = Number(S.metaProtecao) || 0;
  const sp = saldoProtecao(D, S.mes);
  const prog = meta > 0 ? Math.min((sp / meta) * 100, 100) : 0;
  const media = mediaManutencao(D);
  const mesesCobertos = media > 0 ? sp / media : 0;
  const aportes: number[] = MONTH_INDEXES.map((m) => realizado(D, 'protecao', m)).filter((v) => v > 0);
  const aporteMedio = aportes.length ? aportes.reduce((a, b) => a + b, 0) / aportes.length : 0;
  const falta = Math.max(meta - sp, 0);
  const mesesFalta = aporteMedio > 0 ? falta / aporteMedio : null;

  const proximo = S.anoAtivo + 1;
  const jaExiste = !!S.anos[proximo];
  const caixaFinal = saldoCaixa(D, 12, regra);
  const protecaoFinal = saldoProtecao(D, 12);
  const totalEntradas = rendaAno(D);
  const totalAlocado = alocadoAno(D, regra);

  return (
    <div>
      <Card
        title="Colchão de liquidez"
        dotColor="var(--color-prot)"
        right={
          <>
            <Eyebrow>Meta</Eyebrow>
            <MoneyInput value={meta} onCommit={(x) => api.setMeta(x)} className="w-[130px] border border-line" />
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi eyebrow={`Acumulado até ${MESES[S.mes - 1]}`} value={fmt0(sp)} sub="saldo transportado + aportes do ano" />
          <Kpi eyebrow="Falta para a meta" value={fmt0(falta)} sub={meta > 0 ? `${pctTxt(prog)} concluído` : 'defina uma meta'} />
          <Kpi
            eyebrow="Meses de manutenção cobertos"
            value={media > 0 ? mesesCobertos.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—'}
            sub={media > 0 ? `custo médio de ${fmt0(media)}/mês` : 'lance a manutenção para calcular'}
          />
          <Kpi
            eyebrow="Ritmo até a meta"
            value={mesesFalta === null ? '—' : falta === 0 ? 'concluída' : `${Math.ceil(mesesFalta)} meses`}
            sub={aporteMedio > 0 ? `no ritmo de ${fmt0(aporteMedio)}/mês` : 'sem aportes lançados'}
          />
        </div>
        <div className="relative mx-3.5 mb-3.5 h-6.5 overflow-hidden rounded-md bg-line2">
          <i className="block h-full" style={{ width: prog + '%', background: 'linear-gradient(90deg, var(--color-prot), #F0C878)' }} />
          <span className="absolute inset-0 flex items-center justify-center font-[family-name:var(--font-data)] text-[11.5px] tracking-wider">
            {meta > 0 ? `${pctTxt(prog)} · ${fmt0(sp)} de ${fmt0(meta)}` : 'sem meta'}
          </span>
        </div>
        <p className="p-3.5 pt-0 text-[12.5px] leading-normal text-muted">
          A regra de bolso é cobrir de 6 a 12 meses de manutenção — para renda variável ou autônoma, mais perto de 12.
          {media > 0 ? ` No seu custo atual, 6 meses seriam ${fmt0(media * 6)} e 12 meses, ${fmt0(media * 12)}.` : ''}
        </p>
      </Card>

      <Card title={`Saldos de abertura de ${S.anoAtivo}`} right={<Eyebrow>{D.fechado ? 'ano fechado' : 'ano em andamento'}</Eyebrow>}>
        <div className="grid grid-cols-1 gap-3 p-3.5 pb-0 sm:grid-cols-2">
          <div className="rounded-[10px] border border-line p-3">
            <Eyebrow>Caixa transportado</Eyebrow>
            <MoneyInput
              value={D.caixaInicial}
              onCommit={(x) => api.setAbertura({ caixaInicial: x })}
              className="mt-1 w-full border border-line text-left text-[19px]"
            />
            <div className="mt-0.5 text-[11.5px] text-muted">dinheiro livre que veio do ano anterior</div>
          </div>
          <div className="rounded-[10px] border border-line p-3">
            <Eyebrow>Colchão transportado</Eyebrow>
            <MoneyInput
              value={D.protecaoInicial}
              onCommit={(x) => api.setAbertura({ protecaoInicial: x })}
              className="mt-1 w-full border border-line text-left text-[19px]"
            />
            <div className="mt-0.5 text-[11.5px] text-muted">reserva já constituída em 1º de janeiro</div>
          </div>
        </div>
        <p className="p-3.5 text-[12.5px] text-muted">Estes dois valores são preenchidos sozinhos quando você fecha o ano anterior, mas continuam editáveis.</p>
      </Card>

      <Card title={`Fechamento de ${S.anoAtivo}`} right={<Eyebrow>abre {proximo}{jaExiste ? ' (já existe)' : ''}</Eyebrow>}>
        <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi eyebrow="Entradas do ano" value={fmt0(totalEntradas)} />
          <Kpi eyebrow="Alocado nas funções" value={fmt0(totalAlocado)} sub={totalEntradas > 0 ? `${pctTxt((totalAlocado / totalEntradas) * 100)} da renda` : '—'} />
          <Kpi eyebrow="Caixa em 31 de dezembro" value={fmt0(caixaFinal)} valueClassName={caixaFinal < -0.005 ? 'text-alarm' : ''} sub={`vai para o caixa de abertura de ${proximo}`} />
          <Kpi eyebrow="Colchão em 31 de dezembro" value={fmt0(protecaoFinal)} sub={`vai para o colchão de abertura de ${proximo}`} />
        </div>
        <div className="flex flex-wrap items-center gap-2.5 border-t border-line2 bg-[#FAFBFC] px-3 py-2.5">
          <ArmedButton
            className={BTN}
            rotulo={jaExiste ? `Atualizar saldos de ${proximo}` : `Fechar ${S.anoAtivo} e abrir ${proximo}`}
            confirmacao={jaExiste ? 'Confirmar: sobrescrever os saldos de abertura' : 'Confirmar: fechar o ano e transportar os saldos'}
            onConfirmar={() => api.fecharAno()}
          />
          <span className="text-[12.5px] text-muted">
            {jaExiste
              ? 'O ano seguinte já existe: só os saldos de abertura serão atualizados, os lançamentos ficam intactos.'
              : `Cria ${proximo} com as mesmas linhas e tetos, valores zerados, e transporta os dois saldos.`}
          </span>
        </div>
      </Card>

      {S.historico.length > 0 && (
        <Card title="Anos fechados">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] border-collapse">
              <thead>
                <tr>
                  {['Ano', 'Entradas', 'Alocado', 'Caixa final', 'Colchão final'].map((h, i) => (
                    <th key={h} className={'border-b border-line2 px-2.5 py-1.5 font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase ' + (i === 0 ? 'text-left' : 'text-right')}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {S.historico.map((h) => (
                  <tr key={h.ano} className="border-b border-line2 last:border-b-0">
                    <td className="num px-2.5 py-1.5">{h.ano}</td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt0(h.entradas)}</td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt0(h.alocado)}</td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt0(h.caixaFinal)}</td>
                    <td className="num px-2.5 py-1.5 text-right">{fmt0(h.protecaoFinal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
