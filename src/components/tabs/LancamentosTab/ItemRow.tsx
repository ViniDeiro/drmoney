import { TextInput } from '@/components/fields/TextInput';
import { MoneyInput } from '@/components/fields/MoneyInput';
import { SELECT_MINI } from '@/components/ui/styles';
import { MESES_LONG } from '@/constants/months';
import type { AppState, Item } from '@/types';

interface ItemRowProps {
  S: AppState;
  it: Item;
  cor: string;
  atualizar: (campos: Partial<Item>) => void;
  remover: () => void;
}

export function ItemRow({ S, it, cor, atualizar, remover }: ItemRowProps) {
  const v = Number(it.valores[S.mes]) || 0;
  const teto = Number(it.teto) || 0;
  const uso = teto > 0 ? Math.min((v / teto) * 100, 100) : 0;
  const estourou = teto > 0 && v > teto;
  const casal = S.modo === 'casal';

  return (
    <tr className="border-b border-line2 last:border-b-0">
      <td className="px-2.5 py-1.5">
        <TextInput value={it.desc} onCommit={(x) => atualizar({ desc: x })} aria-label="Descrição" />
        {teto > 0 && (
          <div className="mt-0.5 h-[3px] w-[70px] overflow-hidden rounded-sm bg-line2">
            <i className="block h-full rounded-sm" style={{ width: uso + '%', background: estourou ? 'var(--color-alarm)' : cor }} />
          </div>
        )}
      </td>
      {casal && (
        <td className="px-2.5 py-1.5">
          <select className={SELECT_MINI} value={it.rateio} onChange={(e) => atualizar({ rateio: e.target.value as Item['rateio'] })} aria-label="Rateio">
            <option value="prop">proporcional</option>
            <option value="igual">meio a meio</option>
            <option value="p1">só {S.pessoas.p1.nome}</option>
            <option value="p2">só {S.pessoas.p2.nome}</option>
          </select>
        </td>
      )}
      {casal && (
        <td className="px-2.5 py-1.5">
          <select className={SELECT_MINI} value={it.pagador} onChange={(e) => atualizar({ pagador: e.target.value as Item['pagador'] })} aria-label="Quem paga">
            <option value="conjunta">conta conjunta</option>
            <option value="p1">{S.pessoas.p1.nome}</option>
            <option value="p2">{S.pessoas.p2.nome}</option>
          </select>
        </td>
      )}
      <td className="px-2.5 py-1.5 text-right">
        <MoneyInput value={teto} onCommit={(x) => atualizar({ teto: x })} aria-label="Valor máximo" />
      </td>
      <td className="px-2.5 py-1.5 text-right">
        <MoneyInput
          value={v}
          onCommit={(x) => atualizar({ valores: { ...it.valores, [S.mes]: x } })}
          style={estourou ? { color: 'var(--color-alarm)', fontWeight: 600 } : undefined}
          aria-label={'Valor de ' + MESES_LONG[S.mes - 1]}
        />
      </td>
      <td className="w-[34px] px-2.5 py-1.5 text-right">
        <button type="button" className="rounded-md px-1.5 py-1 text-base leading-none text-muted2 hover:bg-[#FBECEA] hover:text-alarm" onClick={remover} title="Remover">
          ×
        </button>
      </td>
    </tr>
  );
}
