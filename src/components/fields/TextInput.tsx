import { useEffect, useState, type InputHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'onCommit'> {
  value: string;
  onCommit: (v: string) => void;
  className?: string;
}

export function TextInput({ value, onCommit, className = '', ...rest }: TextInputProps) {
  const [txt, setTxt] = useState(value || '');
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    if (!editando) setTxt(value || '');
  }, [value, editando]);

  return (
    <input
      {...rest}
      type="text"
      className={twMerge(
        'min-w-[110px] rounded-md border-none bg-transparent px-0.5 py-1 font-inherit text-inherit focus:bg-[#F4F8FA] focus:outline focus:outline-1 focus:outline-line',
        className,
      )}
      value={txt}
      onFocus={() => setEditando(true)}
      onChange={(e) => setTxt(e.target.value)}
      onBlur={() => {
        setEditando(false);
        if (txt !== value) onCommit(txt);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
    />
  );
}
