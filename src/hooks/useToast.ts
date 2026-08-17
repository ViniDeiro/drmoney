import { useCallback, useEffect, useRef, useState } from 'react';

const TOAST_DURATION_MS = 2400;

export function useToast() {
  const [mensagem, setMensagem] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const notificar = useCallback((msg: string) => {
    setMensagem(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMensagem(null), TOAST_DURATION_MS);
  }, []);

  return { mensagem, notificar };
}
