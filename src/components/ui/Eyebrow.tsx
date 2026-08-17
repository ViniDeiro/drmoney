import type { ReactNode } from 'react';

export function Eyebrow({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={'font-[family-name:var(--font-data)] text-[10.5px] tracking-[0.16em] text-muted2 uppercase ' + className}>
      {children}
    </span>
  );
}
