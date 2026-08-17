import { MONTH_INDEXES } from '@/constants/months';
import { realizado } from '@/lib/calculations';
import type { BucketId, YearData } from '@/types';

const W = 74;
const H = 20;

export function Sparkline({ D, bucket, cor }: { D: YearData; bucket: BucketId; cor: string }) {
  const vals = MONTH_INDEXES.map((m) => realizado(D, bucket, m));
  const max = Math.max(...vals, 1);
  const pts = vals
    .map((v, i) => `${((i * (W - 2)) / 11 + 1).toFixed(1)},${(H - 2 - (v / max) * (H - 5)).toFixed(1)}`)
    .join(' ');

  return (
    <svg className="h-5 w-[74px] flex-none" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <line x1={0} y1={H - 1.5} x2={W} y2={H - 1.5} stroke="#43586A" strokeWidth={1} strokeDasharray="2 2" />
      <polyline points={pts} fill="none" stroke={cor} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}
