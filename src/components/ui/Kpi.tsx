import type { ReactNode } from 'react';
import { Eyebrow } from '@/components/ui/Eyebrow';

interface KpiProps {
  eyebrow: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  valueClassName?: string;
}

export function Kpi({ eyebrow, value, sub, valueClassName = '' }: KpiProps) {
  return (
    <div className="rounded-[10px] border border-line p-3">
      <Eyebrow>{eyebrow}</Eyebrow>
      <div className={'mt-1 font-[family-name:var(--font-data)] text-xl tracking-tight tabular-nums ' + valueClassName}>{value}</div>
      {sub && <div className="mt-0.5 text-[11.5px] text-muted">{sub}</div>}
    </div>
  );
}
