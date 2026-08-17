import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { SELECT_MINI, BTN_GHOST, TEXT_INPUT_LINE } from '@/components/ui/styles';
import { TextInput } from '@/components/fields/TextInput';
import { MoneyInput } from '@/components/fields/MoneyInput';
import { BucketCard } from '@/components/tabs/LancamentosTab/BucketCard';
import { itensDo, renda } from '@/lib/calculations';
import { MESES_LONG } from '@/constants/months';
import { fmt } from '@/lib/format';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, BucketRef, YearData } from '@/types';

export function LancamentosTab({ S, D, regra, api }: { S: AppState; D: YearData; regra: BucketRef[]; api: DrMoneyApi }) {
  const [nova, setNova] = useState('');
  const m = S.mes;
  const casal = S.modo === 'casal';
  const adicionar = () => {
    const d = nova.trim();
    if (!d) return;
    api.addEntrada(d);
    setNova('');
  };

  return (
    <div>
      <Card title={`Entradas de ${MESES_LONG[m - 1]}`} dotColor="var(--color-ink)" right={<span className="num text-[13px]">{fmt(renda(D, m))}</span>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse">
            <thead>
              <tr>
                <th className="w-[40%] px-2.5 py-1.5 text-left font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase">Fonte</th>
                <th className="px-2.5 py-1.5 text-left font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase">Natureza</th>
                {casal && <th className="px-2.5 py-1.5 text-left font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase">Titular</th>}
                <th className="px-2.5 py-1.5 text-right font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] text-muted2 uppercase">Valor</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {D.entradas.length === 0 && (
                <tr>
                  <td colSpan={casal ? 5 : 4} className="p-6 text-center text-[13.5px] text-muted">
                    Comece lançando o que entra. Todo o resto é calculado a partir daqui.
                  </td>
                </tr>
              )}
              {D.entradas.map((e) => (
                <tr key={e.id} className="border-b border-line2 last:border-b-0">
                  <td className="px-2.5 py-1.5">
                    <TextInput value={e.desc} onCommit={(x) => api.editEntrada(e.id, { desc: x })} aria-label="Fonte" />
                  </td>
                  <td className="px-2.5 py-1.5">
                    <select className={SELECT_MINI} value={e.tipo} onChange={(ev) => api.editEntrada(e.id, { tipo: ev.target.value as typeof e.tipo })} aria-label="Natureza">
                      <option value="salario">Salário / trabalho</option>
                      <option value="capital">Ganho de capital</option>
                      <option value="outro">Outro</option>
                    </select>
                  </td>
                  {casal && (
                    <td className="px-2.5 py-1.5">
                      <select className={SELECT_MINI} value={e.titular || 'p1'} onChange={(ev) => api.editEntrada(e.id, { titular: ev.target.value as typeof e.titular })} aria-label="Titular">
                        <option value="p1">{S.pessoas.p1.nome}</option>
                        <option value="p2">{S.pessoas.p2.nome}</option>
                      </select>
                    </td>
                  )}
                  <td className="px-2.5 py-1.5 text-right">
                    <MoneyInput value={Number(e.valores[m]) || 0} onCommit={(x) => api.editEntrada(e.id, { valores: { ...e.valores, [m]: x } })} aria-label="Valor" />
                  </td>
                  <td className="w-[34px] px-2.5 py-1.5 text-right">
                    <button type="button" className="rounded-md px-1.5 py-1 text-base leading-none text-muted2 hover:bg-[#FBECEA] hover:text-alarm" onClick={() => api.delEntrada(e.id)} title="Remover">
                      ×
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line2 bg-[#FAFBFC] px-3 py-2.5">
          <input
            type="text"
            value={nova}
            placeholder="Nova fonte de entrada"
            onChange={(e) => setNova(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') adicionar();
            }}
            className={TEXT_INPUT_LINE}
          />
          <button type="button" className={BTN_GHOST} onClick={adicionar}>
            Adicionar
          </button>
        </div>
      </Card>

      {regra.filter((b) => b.ativo || itensDo(D, b.id).length > 0).map((b) => (
        <BucketCard key={b.id} S={S} D={D} b={b} api={api} />
      ))}
    </div>
  );
}
