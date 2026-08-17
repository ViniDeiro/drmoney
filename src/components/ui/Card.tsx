import type { ReactNode } from 'react';

interface CardProps {
  title: ReactNode;
  dotColor?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Card({ title, dotColor, right, children, className = '' }: CardProps) {
  return (
    <div className={'mb-4 overflow-hidden rounded-[10px] border border-line bg-surface ' + className}>
      <div className="flex flex-wrap items-center gap-2.5 border-b border-line2 px-3.5 py-3">
        {dotColor && <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: dotColor }} />}
        <h3 className="m-0 font-[family-name:var(--font-display)] text-[17px] font-semibold tracking-tight">{title}</h3>
        {right && <div className="ml-auto flex flex-wrap items-center gap-2">{right}</div>}
      </div>
      {children}
    </div>
  );
}
