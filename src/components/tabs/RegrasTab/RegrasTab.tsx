import { Card } from '@/components/ui/Card';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { TextInput } from '@/components/fields/TextInput';
import { SELECT_MINI, BTN } from '@/components/ui/styles';
import { PRESETS } from '@/constants/presets';
import { REFS } from '@/constants/refs';
import { somaPct } from '@/lib/regra';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, BucketConfigMap } from '@/types';

export function RegrasTab({ S, api }: { S: AppState; api: DrMoneyApi }) {
  const somaCustom = REFS.reduce((a, r) => a + (Number(S.custom[r.id]?.pct) || 0), 0);

  const faixas = (b: BucketConfigMap) =>
    REFS.map((r) => {
      const c = b[r.id] || { pct: 0 };
      return c.pct > 0 ? <i key={r.id} className="block h-full" style={{ width: c.pct + '%', background: r.cor }} /> : null;
    });

  return (
    <Card title="Regra de alocação" right={<Eyebrow>ativa: {S.regra === 'custom' ? 'personalizada' : PRESETS[S.regra]?.nome} · soma {somaPct(S)}%</Eyebrow>}>
      <div className="grid grid-cols-1 gap-2.5 p-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(PRESETS).map(([k, p]) => (
          <button
            key={k}
            type="button"
            aria-pressed={S.regra === k}
            onClick={() => api.setRegra(k)}
            className={
              'cursor-pointer rounded-[10px] border bg-white p-3 text-left hover:border-muted2 ' +
              (S.regra === k ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]' : 'border-line')
            }
          >
            <h4 className="m-0 font-[family-name:var(--font-data)] text-[15px] tracking-tight">{p.nome}</h4>
            <p className="my-1.5 text-xs leading-snug text-muted">{p.desc}</p>
            <div className="flex h-1.5 overflow-hidden rounded-sm bg-line2">{faixas(p.b)}</div>
          </button>
        ))}
        <button
          type="button"
          aria-pressed={S.regra === 'custom'}
          onClick={() => api.setRegra('custom')}
          className={
            'cursor-pointer rounded-[10px] border bg-white p-3 text-left hover:border-muted2 ' +
            (S.regra === 'custom' ? 'border-ink shadow-[inset_0_0_0_1px_var(--color-ink)]' : 'border-line')
          }
        >
          <h4 className="m-0 font-[family-name:var(--font-data)] text-[15px] tracking-tight">Personalizada</h4>
          <p className="my-1.5 text-xs leading-snug text-muted">Você define os nomes, os percentuais e se cada fatia é um teto ou um piso.</p>
          <div className="flex h-1.5 overflow-hidden rounded-sm bg-line2">{faixas(S.custom)}</div>
        </button>
      </div>

      <div className="border-t border-line2 p-3.5">
        <Eyebrow className="mb-1.5 block">Editor da regra personalizada</Eyebrow>
        {REFS.map((r) => {
          const c = S.custom[r.id] || { pct: 0 };
          return (
            <div className="flex flex-wrap items-center gap-2.5 py-1.5" key={r.id}>
              <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: r.cor }} />
              <TextInput
                value={c.label || r.nome}
                onCommit={(x) => api.setCustom(r.id, { label: x })}
                aria-label="Nome da função"
                className="min-w-[140px] flex-1 rounded-lg border border-line px-2.5 py-1.5 text-[13.5px]"
              />
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={Number(c.pct) || 0}
                onChange={(e) => api.setCustom(r.id, { pct: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })}
                aria-label="Percentual"
                className="w-[78px] rounded-lg border border-line px-2.5 py-1.5 text-right font-[family-name:var(--font-data)] text-[13px]"
              />
              <span className="num">%</span>
              <select
                className={SELECT_MINI}
                value={c.sentido || r.sentido}
                onChange={(e) => api.setCustom(r.id, { sentido: e.target.value as 'teto' | 'piso' })}
                aria-label="Sentido"
              >
                <option value="teto">não passar do valor</option>
                <option value="piso">no mínimo o valor</option>
              </select>
            </div>
          );
        })}
        <div className={'pt-2 font-[family-name:var(--font-data)] text-[12.5px] ' + (somaCustom !== 100 ? 'text-alarm' : 'text-muted')}>
          Soma: {somaCustom}%{somaCustom !== 100 ? ' — ajuste para fechar em 100%.' : ' — fecha certo.'}
        </div>
        <div className="mt-2.5">
          <button type="button" className={BTN} disabled={somaCustom !== 100} onClick={() => api.setRegra('custom')}>
            Usar a regra personalizada
          </button>
        </div>
      </div>

      <p className="p-3.5 pt-0 text-[12.5px] leading-normal text-muted">
        Trocar de regra não move nenhum lançamento: as quatro funções continuam as mesmas, só mudam as metas, os rótulos e a leitura
        do monitor. Uma fatia em 0% fica desligada e suas linhas passam a aparecer como excedente.
      </p>
    </Card>
  );
}
