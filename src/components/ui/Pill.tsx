import { ROTULO_STATUS } from '@/constants/refs';
import type { Status } from '@/types';

const ESTILOS: Record<Status, string> = {
  ok: 'text-[#79D3A2] border-[#2C6647]',
  warn: 'text-[#EFC272] border-[#6B5527]',
  alarm: 'text-[#F79385] border-[#7A362D] animate-blip',
  idle: 'text-[#7E93A0] border-[#334553]',
};

export function Pill({ status }: { status: Status }) {
  return (
    <span
      className={
        'inline-block rounded-full border px-1.5 py-0.5 font-[family-name:var(--font-data)] text-[9.5px] tracking-[0.1em] whitespace-nowrap uppercase ' +
        ESTILOS[status]
      }
    >
      {ROTULO_STATUS[status]}
    </span>
  );
}
