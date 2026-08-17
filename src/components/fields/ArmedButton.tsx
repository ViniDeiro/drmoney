import { useEffect, useRef, useState } from 'react';

interface ArmedButtonProps {
  rotulo: string;
  confirmacao: string;
  onConfirmar: () => void;
  className?: string;
}

const ARM_TIMEOUT_MS = 4000;

const GHOST = 'border border-line bg-transparent text-text hover:border-muted2 hover:bg-[#F2F6F8]';
const DANGER_ARMED = 'border border-[#F0C9C3] bg-transparent text-alarm hover:bg-[#FBECEA]';

/** Botão de ação destrutiva: primeiro clique arma, segundo confirma. Desarma sozinho após alguns segundos. */
export function ArmedButton({ rotulo, confirmacao, onConfirmar, className = GHOST }: ArmedButtonProps) {
  const [armado, setArmado] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(t.current), []);

  return (
    <button
      type="button"
      className={
        'rounded-md px-3.5 py-1.5 font-[family-name:var(--font-data)] text-[11.5px] tracking-wider uppercase cursor-pointer ' +
        (armado ? DANGER_ARMED : className)
      }
      onClick={() => {
        if (!armado) {
          setArmado(true);
          clearTimeout(t.current);
          t.current = setTimeout(() => setArmado(false), ARM_TIMEOUT_MS);
        } else {
          clearTimeout(t.current);
          setArmado(false);
          onConfirmar();
        }
      }}
    >
      {armado ? confirmacao : rotulo}
    </button>
  );
}
