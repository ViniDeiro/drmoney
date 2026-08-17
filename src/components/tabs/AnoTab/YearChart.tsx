import type { ReactNode } from 'react';
import { MESES, MONTH_INDEXES } from '@/constants/months';
import { realizado, renda } from '@/lib/calculations';
import { fmt } from '@/lib/format';
import type { BucketRef, YearData } from '@/types';

const W = 720;
const H = 170;
const PAD = 22;

export function YearChart({ D, regra }: { D: YearData; regra: BucketRef[] }) {
  const bw = (W - PAD * 2) / 12;
  let max = 0;
  for (const m of MONTH_INDEXES) max = Math.max(max, renda(D, m), regra.reduce((a, b) => a + realizado(D, b.id, m), 0));
  if (max <= 0) max = 1;

  const barras: ReactNode[] = [];
  const marcas: ReactNode[] = [];
  const rotulos: ReactNode[] = [];

  for (const m of MONTH_INDEXES) {
    const x = PAD + (m - 1) * bw + bw * 0.18;
    const w = bw * 0.64;
    let y = H - 22;
    regra.forEach((b) => {
      const v = realizado(D, b.id, m);
      if (v <= 0) return;
      const h = (v / max) * (H - 42);
      y -= h;
      barras.push(
        <rect key={b.id + m} x={x} y={y} width={w} height={h} fill={b.cor} rx="1.5">
          <title>{`${b.nome} · ${MESES[m - 1]} · ${fmt(v)}`}</title>
        </rect>,
      );
    });
    const r = renda(D, m);
    if (r > 0) {
      const yr = H - 22 - (r / max) * (H - 42);
      marcas.push(
        <line key={'r' + m} x1={x - 3} y1={yr} x2={x + w + 3} y2={yr} stroke="#12202B" strokeWidth="1.6">
          <title>{`Entradas de ${MESES[m - 1]} · ${fmt(r)}`}</title>
        </line>,
      );
    }
    rotulos.push(
      <text key={'t' + m} x={x + w / 2} y={H - 7} textAnchor="middle" fontSize="9.5" fill="#8B9AA2" fontFamily="ui-monospace, Menlo, monospace">
        {MESES[m - 1]}
      </text>,
    );
  }

  return (
    <div className="px-3.5 pt-1.5 pb-4">
      <svg className="h-[170px] w-full" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label="Alocação mês a mês">
        {barras}
        {marcas}
        {rotulos}
      </svg>
      <div className="mt-2">
        {regra.map((b) => (
          <span key={b.id} className="mr-3.5 inline-flex items-center gap-1.5 text-[11.5px] text-muted">
            <i className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: b.cor }} />
            {b.nome}
          </span>
        ))}
      </div>
    </div>
  );
}
