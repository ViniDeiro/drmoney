import { useEffect, useState, type CSSProperties, type InputHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';
import { fmt, parseNum } from '@/lib/format';

interface MoneyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onCommit' | 'style'> {
  value: number;
  onCommit: (v: number) => void;
  className?: string;
  style?: CSSProperties;
}

export function MoneyInput({ value, onCommit, className = '', style, ...rest }: MoneyInputProps) {
  const [txt, setTxt] = useState('');
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    if (!editando) setTxt(value ? fmt(value) : '');
  }, [value, editando]);

  return (
    <input
      {...rest}
      type="text"
      inputMode="decimal"
      style={style}
      className={twMerge(
        'w-28 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-right font-[family-name:var(--font-data)] text-[13px] tabular-nums text-text hover:border-line focus:border-ink focus:bg-white focus:outline-none',
        value ? 'bg-line2/40' : '',
        className,
      )}
      value={txt}
      placeholder="—"
      onFocus={() => {
        setEditando(true);
        setTxt(value ? String(value).replace('.', ',') : '');
      }}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={() => {
        setEditando(false);
        const v = parseNum(txt);
        setTxt(v ? fmt(v) : '');
        if (v !== (Number(value) || 0)) onCommit(v);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}
