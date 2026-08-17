import { useCallback, useEffect, useState } from 'react';

export interface Usuario {
  id: string;
  email: string;
  nome: string;
}

async function postJson(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export function useAuth() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        if (vivo) setUsuario((data.user as Usuario | null) ?? null);
      })
      .catch(() => {
        if (vivo) setUsuario(null);
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  const entrar = useCallback(async (email: string, password: string) => {
    setErro(null);
    setEnviando(true);
    try {
      const { ok, data } = await postJson('/api/auth/login', { email, password });
      if (!ok) {
        setErro(typeof data.erro === 'string' ? data.erro : 'Não foi possível entrar.');
        return false;
      }
      setUsuario(data.user as Usuario);
      return true;
    } catch {
      setErro('Não consegui conectar ao servidor.');
      return false;
    } finally {
      setEnviando(false);
    }
  }, []);

  const cadastrar = useCallback(async (email: string, password: string, nome: string) => {
    setErro(null);
    setEnviando(true);
    try {
      const { ok, data } = await postJson('/api/auth/signup', { email, password, nome });
      if (!ok) {
        setErro(typeof data.erro === 'string' ? data.erro : 'Não foi possível criar a conta.');
        return false;
      }
      setUsuario(data.user as Usuario);
      return true;
    } catch {
      setErro('Não consegui conectar ao servidor.');
      return false;
    } finally {
      setEnviando(false);
    }
  }, []);

  const sair = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // segue o baile: limpamos o usuário local de qualquer forma
    }
    setUsuario(null);
  }, []);

  return { usuario, carregando, enviando, erro, entrar, cadastrar, sair };
}
