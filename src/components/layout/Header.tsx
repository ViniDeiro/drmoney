import { MESES } from '@/constants/months';
import { PRESETS } from '@/constants/presets';
import type { Usuario } from '@/auth/useAuth';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, MonthIndex } from '@/types';

interface HeaderProps {
  S: AppState;
  api: DrMoneyApi;
  anosDisponiveis: number[];
  usuario: Usuario;
  onSair: () => void;
}

export function Header({ S, api, anosDisponiveis, usuario, onSair }: HeaderProps) {
  return (
    <header className="bg-ink pt-4.5 text-[#EAF1F4]">
      <div className="mx-auto max-w-[1180px] px-4">
        <div className="flex flex-wrap items-center gap-3">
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
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden font-[family-name:var(--font-data)] text-[10.5px] tracking-[0.18em] text-[#7E93A0] uppercase sm:block">
              {usuario.nome}
            </span>
            <button
              type="button"
              onClick={onSair}
              className="font-[family-name:var(--font-data)] text-[10.5px] tracking-[0.16em] text-[#7E93A0] uppercase underline hover:text-[#D5E2E8]"
            >
              Sair
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="font-[family-name:var(--font-data)] text-[10.5px] tracking-[0.16em] text-[#7E93A0] uppercase" htmlFor="dm-ano">
            Ano
          </label>
          <select id="dm-ano" className={SELECT_DARK} value={S.anoAtivo} onChange={(e) => api.irParaAno(Number(e.target.value))}>
            {anosDisponiveis.map((a) => (
              <option key={a} value={a}>
                {a}
                {S.anos[a] ? '' : ' · criar'}
              </option>
            ))}
          </select>

          <label className="ml-2 font-[family-name:var(--font-data)] text-[10.5px] tracking-[0.16em] text-[#7E93A0] uppercase" htmlFor="dm-regra">
            Regra
          </label>
          <select id="dm-regra" className={SELECT_DARK} value={S.regra} onChange={(e) => api.setRegra(e.target.value)}>
            {Object.entries(PRESETS).map(([k, p]) => (
              <option key={k} value={k}>
                {p.nome}
              </option>
            ))}
            <option value="custom">Personalizada</option>
          </select>

          <div className="ml-auto flex overflow-hidden rounded-full border border-[#2C3B49]" role="group" aria-label="Modo">
            <button type="button" className={switchBtn(S.modo === 'individual')} aria-pressed={S.modo === 'individual'} onClick={() => api.setModo('individual')}>
              Individual
            </button>
            <button type="button" className={switchBtn(S.modo === 'casal')} aria-pressed={S.modo === 'casal'} onClick={() => api.setModo('casal')}>
              Casal
            </button>
          </div>
        </div>

        <div className="flex gap-1 overflow-x-auto py-3.5" role="group" aria-label="Mês">
          {MESES.map((x, i) => {
            const mes = (i + 1) as MonthIndex;
            const ativo = S.mes === mes;
            return (
              <button
                key={x}
                type="button"
                aria-pressed={ativo}
                onClick={() => api.setMes(mes)}
                className={
                  'flex-none rounded-full border px-3.5 py-1.5 font-[family-name:var(--font-data)] text-[11.5px] tracking-wider uppercase ' +
                  (ativo ? 'border-[#EAF1F4] bg-[#EAF1F4] font-semibold text-ink' : 'border-[#2C3B49] text-[#9DB0BB] hover:border-[#43586A] hover:text-[#D5E2E8]')
                }
              >
                {x}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}

const SELECT_DARK =
  'rounded-lg border border-[#2C3B49] bg-ink2 px-2.5 py-1.5 font-[family-name:var(--font-data)] text-[12.5px] text-[#EAF1F4] focus:outline-2 focus:outline-cresc focus:outline-offset-1';

function switchBtn(ativo: boolean) {
  return (
    'px-3.5 py-1.5 font-[family-name:var(--font-data)] text-[11.5px] tracking-wider uppercase cursor-pointer ' +
    (ativo ? 'bg-[#EAF1F4] font-semibold text-ink' : 'bg-transparent text-[#9DB0BB]')
  );
}
