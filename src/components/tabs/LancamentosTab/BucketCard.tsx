import { Fragment, useState, type CSSProperties, type ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { SELECT_MINI, BTN_GHOST } from '@/components/ui/styles';
import { ItemRow } from '@/components/tabs/LancamentosTab/ItemRow';
import { MESES } from '@/constants/months';
import { itensDo, somaMes } from '@/lib/calculations';
import { fmt } from '@/lib/format';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, BucketRef, YearData } from '@/types';

export function BucketCard({ S, D, b, api }: { S: AppState; D: YearData; b: BucketRef; api: DrMoneyApi }) {
  const [novo, setNovo] = useState('');
  const [grupo, setGrupo] = useState(b.grupos[0]);
  const m = S.mes;
  const casal = S.modo === 'casal';

  const adicionar = () => {
    const desc = novo.trim();
    if (!desc) return;
    api.addItem({ bucket: b.id, grupo: b.grupos.length > 1 ? grupo : b.grupos[0], desc });
    setNovo('');
  };

  return (
    <Card
      title={b.nome}
      dotColor={b.cor}
      right={
        <>
          <span className="font-[family-name:var(--font-data)] text-[10.5px] tracking-[0.16em] text-muted2 uppercase">
            {b.pct}% · {b.sentido === 'teto' ? 'teto' : 'piso'}
          </span>
          <span className="num text-[13px]">
            {fmt(somaMes(itensDo(D, b.id), m))}
          </span>
        </>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse">
          <thead>
            <tr>
              <Th style={{ width: casal ? '30%' : '46%' }}>Descrição</Th>
              {casal && <Th>Rateio</Th>}
              {casal && <Th>Quem paga</Th>}
              <Th right>Valor máximo</Th>
              <Th right>{MESES[m - 1]}</Th>
              <th />
            </tr>
          </thead>
          <tbody>
            {b.grupos.map((g) => {
              const lista = itensDo(D, b.id, g);
              return (
                <Fragment key={g}>
                  <tr className="bg-[#F7F9FA]">
                    <td colSpan={casal ? 6 : 4} className="px-2.5 py-1.5 font-[family-name:var(--font-data)] text-[10px] tracking-[0.12em] text-muted uppercase">
                      {g} · {fmt(somaMes(lista, m))}
                    </td>
                  </tr>
                  {lista.map((it) => (
                    <ItemRow key={it.id} S={S} it={it} cor={b.cor} atualizar={(campos) => api.editItem(it.id, campos)} remover={() => api.delItem(it.id)} />
                  ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line2 bg-[#FAFBFC] px-3 py-2.5">
        <input
          type="text"
          value={novo}
          placeholder={'Nova linha em ' + b.nome}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') adicionar();
          }}
          className="min-w-[150px] flex-1 rounded-lg border border-line px-2.5 py-1.5 text-[13.5px]"
        />
        {b.grupos.length > 1 && (
          <select className={SELECT_MINI} value={grupo} onChange={(e) => setGrupo(e.target.value)} aria-label="Grupo">
            {b.grupos.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        )}
        <button type="button" className={BTN_GHOST} onClick={adicionar}>
          Adicionar
        </button>
      </div>
    </Card>
  );
}

function Th({ children, right, style }: { children?: ReactNode; right?: boolean; style?: CSSProperties }) {
  return (
    <th
      style={style}
      className={
        'border-b border-line2 px-2.5 py-1.5 font-[family-name:var(--font-data)] text-[9.5px] font-medium tracking-[0.11em] whitespace-nowrap text-muted2 uppercase ' +
        (right ? 'text-right' : 'text-left')
      }
    >
      {children}
    </th>
  );
}
