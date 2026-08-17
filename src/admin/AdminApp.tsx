import { useEffect, useState } from 'react';
import { AdminSessionView } from '@/admin/AdminSessionView';
import { buscarSessao, buscarSessoes, NaoAutorizado, type DetalheSessao, type ResumoSessao } from '@/admin/api';
import { BTN } from '@/components/ui/styles';

const CHAVE_STORAGE = 'drmoney:adminKey';

export default function AdminApp() {
  const [chave, setChave] = useState('');
  const [autenticado, setAutenticado] = useState(false);
  const [sessoes, setSessoes] = useState<ResumoSessao[]>([]);
  const [selecionada, setSelecionada] = useState<string | null>(null);
  const [detalhe, setDetalhe] = useState<DetalheSessao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const entrar = async (chaveTentativa: string) => {
    setErro(null);
    setCarregando(true);
    try {
      const lista = await buscarSessoes(chaveTentativa);
      sessionStorage.setItem(CHAVE_STORAGE, chaveTentativa);
      setChave(chaveTentativa);
      setSessoes(lista);
      setAutenticado(true);
    } catch (e) {
      sessionStorage.removeItem(CHAVE_STORAGE);
      setAutenticado(false);
      setErro(e instanceof NaoAutorizado ? 'Chave incorreta.' : 'Não consegui conectar ao servidor.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    const salva = sessionStorage.getItem(CHAVE_STORAGE);
    if (salva) entrar(salva);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sessaoSelecionada = sessoes.find((s) => s.sessionId === selecionada) ?? null;

  useEffect(() => {
    if (!selecionada || !sessaoSelecionada?.temDados) {
      setDetalhe(null);
      return;
    }
    buscarSessao(chave, selecionada)
      .then(setDetalhe)
      .catch(() => setErro('Não consegui carregar essa sessão.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionada, chave]);

  if (!autenticado) {
    return (
      <div className="flex min-h-full items-center justify-center bg-paper p-6">
        <form
          className="w-full max-w-sm rounded-[10px] border border-line bg-surface p-6"
          onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            entrar(String(fd.get('chave') ?? ''));
          }}
        >
          <h1 className="mb-1 font-[family-name:var(--font-display)] text-xl">Dr. Money · painel</h1>
          <p className="mb-4 text-[13px] text-muted">Acesso restrito. Cole a chave de administrador para ver os dados sincronizados.</p>
          <input
            type="password"
            name="chave"
            autoFocus
            placeholder="Chave de administrador"
            className="mb-3 w-full rounded-lg border border-line px-3 py-2 text-[14px]"
          />
          {erro && <p className="mb-3 text-[12.5px] text-alarm">{erro}</p>}
          <button type="submit" className={BTN} disabled={carregando}>
            {carregando ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-paper text-text">
      <header className="border-b border-line bg-surface px-4 py-3">
        <div className="mx-auto flex max-w-[1180px] items-center gap-3">
          <h1 className="font-[family-name:var(--font-display)] text-lg">Dr. Money · painel</h1>
          <span className="text-[12.5px] text-muted">{sessoes.length} cliente(s) cadastrado(s)</span>
          <button
            type="button"
            className="ml-auto text-[12.5px] text-muted underline"
            onClick={() => {
              sessionStorage.removeItem(CHAVE_STORAGE);
              setAutenticado(false);
              setSelecionada(null);
            }}
          >
            sair
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1180px] gap-4 px-4 py-4">
        <aside className="w-64 flex-none">
          <ul className="overflow-hidden rounded-[10px] border border-line bg-surface">
            {sessoes.length === 0 && <li className="p-3 text-[13px] text-muted">Nenhum cliente cadastrado ainda.</li>}
            {sessoes.map((s) => (
              <li key={s.sessionId} className="border-b border-line2 last:border-b-0">
                <button
                  type="button"
                  onClick={() => setSelecionada(s.sessionId)}
                  className={'w-full px-3 py-2.5 text-left text-[13px] hover:bg-[#F2F6F8] ' + (selecionada === s.sessionId ? 'bg-[#F2F6F8] font-semibold' : '')}
                >
                  <div>{s.nome}</div>
                  <div className="truncate text-[11px] text-muted">{s.email}</div>
                  <div className="text-[11px] text-muted">
                    {s.temDados
                      ? `${s.modo === 'casal' ? 'casal' : 'individual'} · ${s.anoAtivo} · ${new Date(s.updatedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
                      : 'sem lançamentos ainda'}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="min-w-0 flex-1">
          {erro && <p className="mb-3 text-[12.5px] text-alarm">{erro}</p>}
          {!selecionada && <p className="text-[13px] text-muted">Selecione um cliente à esquerda para ver os lançamentos.</p>}
          {selecionada && sessaoSelecionada && !sessaoSelecionada.temDados && (
            <p className="text-[13px] text-muted">Esse cliente ainda não lançou nenhum dado.</p>
          )}
          {selecionada && sessaoSelecionada?.temDados && !detalhe && !erro && <p className="text-[13px] text-muted">Carregando…</p>}
          {detalhe && <AdminSessionView state={detalhe.state} updatedAt={detalhe.updatedAt} />}
        </main>
      </div>
    </div>
  );
}
