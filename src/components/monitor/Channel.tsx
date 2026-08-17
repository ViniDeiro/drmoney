import { Pill } from '@/components/ui/Pill';
import { Sparkline } from '@/components/monitor/Sparkline';
import { fmt } from '@/lib/format';
import { statusDe } from '@/lib/calculations';
import type { BucketRef, YearData } from '@/types';

function larguraTrack(razao: number): string {
  const r = Math.max(razao, 0);
  return (r <= 1 ? r * 72 : Math.min(72 + (r - 1) * 72, 100)).toFixed(1);
}

export function Channel({ D, bucket, real, alvo }: { D: YearData; bucket: BucketRef; real: number; alvo: number }) {
  const status = statusDe(bucket, real, alvo);
  const razao = alvo > 0 ? real / alvo : real > 0 ? 1.4 : 0;
  const dif = alvo - real;
  const estourou = razao > 1.001;

  return (
    <article
      className={'relative overflow-hidden rounded-[10px] border border-[#253341] bg-ink2 p-3 pt-3 pb-2.5' + (bucket.ativo ? '' : ' opacity-[0.42]')}
    >
      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ background: bucket.cor }} />
      <div className="flex items-baseline justify-between gap-1.5">
        <div className="text-xs leading-tight font-semibold text-[#D9E6EC]">{bucket.nome}</div>
        <div className="font-[family-name:var(--font-data)] text-[11px]" style={{ color: bucket.cor }}>
          {bucket.pct}%
        </div>
      </div>
      <div className="mt-2 mb-0.5 font-[family-name:var(--font-data)] text-[22px] tracking-tight tabular-nums text-[#F2F7F9]">
        {fmt(real)}
      </div>
      <div className="font-[family-name:var(--font-data)] text-[10.5px] text-[#7E93A0]">meta {fmt(alvo)}</div>
      <div className="relative my-2.5 h-1.5 overflow-hidden rounded-[3px] bg-[#0B1219]">
        <i
          className="absolute inset-y-0 left-0 rounded-[3px]"
          style={{ width: larguraTrack(razao) + '%', background: estourou ? 'var(--color-alarm)' : bucket.cor }}
        />
        <b className="absolute -inset-y-[3px] left-[72%] w-0.5 bg-[#EAF1F4] opacity-75" />
      </div>
      <div className="font-[family-name:var(--font-data)] text-[10.5px] text-[#7E93A0]">
        {bucket.sentido === 'teto'
          ? dif >= 0
            ? `sobram ${fmt(dif)} no teto`
            : `${fmt(-dif)} acima do teto`
          : dif > 0
            ? `faltam ${fmt(dif)} de aporte`
            : `${fmt(-dif)} além da meta`}
      </div>
      <div className="mt-2 flex items-center justify-between gap-1.5">
        <Pill status={status} />
        <Sparkline D={D} bucket={bucket.id} cor={bucket.cor} />
      </div>
    </article>
  );
}
