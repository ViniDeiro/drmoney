import { useMemo, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { Monitor } from '@/components/monitor/Monitor';
import { Toast } from '@/components/Toast';
import { LancamentosTab } from '@/components/tabs/LancamentosTab/LancamentosTab';
import { AnoTab } from '@/components/tabs/AnoTab/AnoTab';
import { CasalTab } from '@/components/tabs/CasalTab/CasalTab';
import { SaldosTab } from '@/components/tabs/SaldosTab/SaldosTab';
import { RegrasTab } from '@/components/tabs/RegrasTab/RegrasTab';
import { DadosTab } from '@/components/tabs/DadosTab/DadosTab';
import { useDrMoneyState, type DrMoneyApi } from '@/hooks/useDrMoneyState';
import { dadosAno, regraDe } from '@/lib/regra';
import { useAuth, type Usuario } from '@/auth/useAuth';
import { LoginScreen } from '@/auth/LoginScreen';
import type { AppState } from '@/types';

type TabKey = 'lanc' | 'ano' | 'casal' | 'saldos' | 'regras' | 'dados';

export default function App() {
  const { usuario, carregando, enviando, erro, entrar, cadastrar, sair } = useAuth();

  if (carregando) {
    return (
      <div className="flex min-h-full items-center justify-center bg-ink">
        <p className="text-[13px] text-[#9DB0BB]">Carregando…</p>
      </div>
    );
  }

  if (!usuario) {
    return <LoginScreen erro={erro} enviando={enviando} onEntrar={entrar} onCadastrar={cadastrar} />;
  }

  return <AuthenticatedApp usuario={usuario} onSair={sair} />;
}

function AuthenticatedApp({ usuario, onSair }: { usuario: Usuario; onSair: () => void }) {
  const { S, api, aviso, carregando, erroCarregar } = useDrMoneyState();
  const [aba, setAba] = useState<TabKey>('lanc');

  if (carregando || !S) {
    return (
      <div className="flex min-h-full items-center justify-center bg-paper">
        <p className="text-[13px] text-muted">{erroCarregar ?? 'Carregando seus dados…'}</p>
      </div>
    );
  }

  return <AppShell S={S} api={api} aviso={aviso} usuario={usuario} onSair={onSair} aba={aba} setAba={setAba} />;
}

function AppShell({
  S,
  api,
  aviso,
  usuario,
  onSair,
  aba,
  setAba,
}: {
  S: AppState;
  api: DrMoneyApi;
  aviso: string | null;
  usuario: Usuario;
  onSair: () => void;
  aba: TabKey;
  setAba: (a: TabKey) => void;
}) {
  const D = dadosAno(S);
  const { regra: regraAtiva, custom } = S;
  const regra = useMemo(() => regraDe({ regra: regraAtiva, custom }), [regraAtiva, custom]);

  const anosDisponiveis = useMemo(() => {
    const base = new Date().getFullYear();
    const set = new Set(Object.keys(S.anos).map(Number));
    for (let a = base; a <= base + 2; a++) set.add(a);
    set.add(S.anoAtivo + 1);
    return [...set].sort((a, b) => a - b);
  }, [S.anos, S.anoAtivo]);

  if (!D) {
    return (
      <div className="min-h-full bg-paper text-text">
        <p className="p-6 text-center text-muted">Ano sem dados.</p>
      </div>
    );
  }

  const abas: Array<[TabKey, string]> = [
    ['lanc', 'Lançamentos'],
    ['ano', 'Ano inteiro'],
    ...(S.modo === 'casal' ? ([['casal', 'Casal']] as Array<[TabKey, string]>) : []),
    ['saldos', 'Saldos'],
    ['regras', 'Regras'],
    ['dados', 'Dados'],
  ];
  const abaAtual = abas.some(([k]) => k === aba) ? aba : 'lanc';

  return (
    <div className="min-h-full bg-paper text-text">
      <Header S={S} api={api} anosDisponiveis={anosDisponiveis} usuario={usuario} onSair={onSair} />
      <Monitor S={S} D={D} regra={regra} />

      <main className="mx-auto max-w-[1180px] px-4">
        <nav className="mt-5.5 mb-4.5 flex gap-0.5 overflow-x-auto border-b border-line" role="tablist" aria-label="Seções">
          {abas.map(([k, rotulo]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-pressed={abaAtual === k}
              aria-selected={abaAtual === k}
              onClick={() => setAba(k)}
              className={
                'flex-none border-b-2 px-3.5 py-2.5 font-[family-name:var(--font-data)] text-[11.5px] tracking-wider uppercase ' +
                (abaAtual === k ? 'border-ink font-semibold text-text' : 'border-transparent text-muted hover:text-text')
              }
            >
              {rotulo}
            </button>
          ))}
        </nav>

        {abaAtual === 'lanc' && <LancamentosTab S={S} D={D} regra={regra} api={api} />}
        {abaAtual === 'ano' && <AnoTab S={S} D={D} regra={regra} api={api} />}
        {abaAtual === 'casal' && <CasalTab S={S} D={D} regra={regra} api={api} />}
        {abaAtual === 'saldos' && <SaldosTab S={S} D={D} regra={regra} api={api} />}
        {abaAtual === 'regras' && <RegrasTab S={S} api={api} />}
        {abaAtual === 'dados' && <DadosTab S={S} D={D} api={api} />}

        <p className="py-7 pb-8 text-[11.5px] leading-relaxed text-muted2">
          Dr. Money · ferramenta de planejamento pessoal. Os cálculos seguem a regra de alocação escolhida e os valores lançados por
          você; não constituem recomendação de investimento. Seus dados ficam salvos na sua conta ({usuario.email}).
        </p>
      </main>

      <Toast mensagem={aviso} />
    </div>
  );
}
