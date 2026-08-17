import { useState, type FormEvent } from 'react';
import { BTN } from '@/components/ui/styles';

interface LoginScreenProps {
  erro: string | null;
  enviando: boolean;
  onEntrar: (email: string, password: string) => Promise<boolean>;
  onCadastrar: (email: string, password: string, nome: string) => Promise<boolean>;
}

type Modo = 'entrar' | 'cadastrar';

export function LoginScreen({ erro, enviando, onEntrar, onCadastrar }: LoginScreenProps) {
  const [modo, setModo] = useState<Modo>('entrar');

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get('email') ?? '').trim();
    const password = String(fd.get('password') ?? '');
    if (modo === 'entrar') {
      onEntrar(email, password);
    } else {
      onCadastrar(email, password, String(fd.get('nome') ?? '').trim());
    }
  };

  return (
    <div className="flex min-h-full flex-col bg-ink text-[#EAF1F4]">
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center justify-center gap-3">
            <svg className="h-6.5 w-13 flex-none" viewBox="0 0 64 26" aria-hidden="true">
              <polyline
                points="0,15 12,15 17,15 21,5 25,23 29,11 33,15 44,15 48,10 52,15 64,15"
                fill="none"
                stroke="var(--color-cresc)"
                strokeWidth={2.2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
            <div className="font-[family-name:var(--font-display)] text-[26px] leading-none tracking-tight">
              Dr. <span className="text-cresc">Money</span>
            </div>
          </div>

          <form onSubmit={onSubmit} className="rounded-[10px] border border-[#2C3B49] bg-ink2 p-6">
            <h1 className="mb-1 font-[family-name:var(--font-display)] text-lg">
              {modo === 'entrar' ? 'Entrar na sua conta' : 'Criar sua conta'}
            </h1>
            <p className="mb-4 text-[13px] text-[#9DB0BB]">
              {modo === 'entrar' ? 'Seus lançamentos ficam salvos na nuvem, acessíveis de qualquer aparelho.' : 'Leva menos de um minuto — e nada aqui é lançamento em pedra, dá pra ajustar depois.'}
            </p>

            {modo === 'cadastrar' && (
              <label className="mb-3 block">
                <span className="mb-1 block text-[12px] text-[#9DB0BB]">Seu nome</span>
                <input name="nome" type="text" required autoComplete="name" className={INPUT} />
              </label>
            )}
            <label className="mb-3 block">
              <span className="mb-1 block text-[12px] text-[#9DB0BB]">E-mail</span>
              <input name="email" type="email" required autoComplete="email" className={INPUT} />
            </label>
            <label className="mb-1 block">
              <span className="mb-1 block text-[12px] text-[#9DB0BB]">Senha</span>
              <input
                name="password"
                type="password"
                required
                minLength={modo === 'cadastrar' ? 8 : undefined}
                autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
                className={INPUT}
              />
            </label>
            {modo === 'cadastrar' && <p className="mb-3 text-[11.5px] text-[#7E93A0]">Pelo menos 8 caracteres.</p>}

            {erro && <p className={'text-[12.5px] text-[#F79385] ' + (modo === 'cadastrar' ? 'mb-3' : 'mt-3 mb-3')}>{erro}</p>}

            <button type="submit" className={BTN + ' mt-2 w-full text-center'} disabled={enviando}>
              {enviando ? 'Um instante…' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}
            </button>
          </form>

          <p className="mt-4 text-center text-[12.5px] text-[#7E93A0]">
            {modo === 'entrar' ? (
              <>
                Ainda não tem conta?{' '}
                <button type="button" className="underline hover:text-[#D5E2E8]" onClick={() => setModo('cadastrar')}>
                  Criar agora
                </button>
              </>
            ) : (
              <>
                Já tem conta?{' '}
                <button type="button" className="underline hover:text-[#D5E2E8]" onClick={() => setModo('entrar')}>
                  Entrar
                </button>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

const INPUT = 'w-full rounded-lg border border-[#2C3B49] bg-ink px-3 py-2 text-[14px] text-[#EAF1F4] focus:border-cresc focus:outline-none';
