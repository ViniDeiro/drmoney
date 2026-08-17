import { useMemo, useState, type ChangeEvent } from 'react';
import { BTN, BTN_GHOST, SELECT_MINI } from '@/components/ui/styles';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { MESES, MONTH_INDEXES } from '@/constants/months';
import { REFS } from '@/constants/refs';
import { fmt0, parseNum } from '@/lib/format';
import { parseSpreadsheet, type ParsedSheet, type ParsedWorkbook } from '@/lib/spreadsheet';
import type { DestinoImportacao, DrMoneyApi, LinhaImportada } from '@/hooks/useDrMoneyState';
import type { BucketId, MonthIndex } from '@/types';

type Papel = 'ignorar' | 'descricao' | 'valor_atual' | `mes_${MonthIndex}`;

const OPCOES_PAPEL: Array<{ value: Papel; label: string }> = [
  { value: 'ignorar', label: 'Ignorar' },
  { value: 'descricao', label: 'Descrição' },
  { value: 'valor_atual', label: `Valor (mês atual)` },
  ...MONTH_INDEXES.map((m) => ({ value: `mes_${m}` as Papel, label: MESES[m - 1] })),
];

type Etapa = 'upload' | 'aba' | 'destino' | 'mapear' | 'preview';

interface ImportWizardProps {
  api: DrMoneyApi;
  mesAtual: MonthIndex;
  onClose: () => void;
  onImportado: () => void;
}

export function ImportWizard({ api, mesAtual, onClose, onImportado }: ImportWizardProps) {
  const [etapa, setEtapa] = useState<Etapa>('upload');
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [workbook, setWorkbook] = useState<ParsedWorkbook | null>(null);
  const [nomeAba, setNomeAba] = useState<string | null>(null);
  const [destino, setDestino] = useState<DestinoImportacao>({ tipo: 'despesa', bucket: 'manutencao', grupo: REFS[0].grupos[0] });
  const [mapeamento, setMapeamento] = useState<Record<number, Papel>>({});
  const [linhasAtivas, setLinhasAtivas] = useState<boolean[]>([]);

  const sheet: ParsedSheet | null = workbook && nomeAba ? workbook.sheets[nomeAba] : null;

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setErro(null);
    setCarregando(true);
    try {
      const wb = await parseSpreadsheet(f);
      const primeiraAba = wb.sheetNames[0];
      if (!primeiraAba || !wb.sheets[primeiraAba]?.headers.length) {
        setErro('Não encontrei nenhuma linha de cabeçalho nesse arquivo.');
        return;
      }
      setWorkbook(wb);
      setNomeAba(primeiraAba);
      setEtapa(wb.sheetNames.length > 1 ? 'aba' : 'destino');
    } catch {
      setErro('Não consegui ler esse arquivo. Confirme que é um .xlsx, .xls ou .csv válido.');
    } finally {
      setCarregando(false);
    }
  };

  const linhasCalculadas: LinhaImportada[] = useMemo(() => {
    if (!sheet) return [];
    const descIdx = Object.entries(mapeamento).find(([, papel]) => papel === 'descricao')?.[0];
    if (descIdx === undefined) return [];
    return sheet.rows.map((row) => {
      const desc = String(row[Number(descIdx)] ?? '').trim();
      const valores: Partial<Record<MonthIndex, number>> = {};
      for (const [idxTxt, papel] of Object.entries(mapeamento)) {
        if (papel === 'ignorar' || papel === 'descricao') continue;
        const num = parseNum(row[Number(idxTxt)]);
        if (!num) continue;
        const mes: MonthIndex = papel === 'valor_atual' ? mesAtual : (Number(papel.split('_')[1]) as MonthIndex);
        valores[mes] = (valores[mes] ?? 0) + num;
      }
      return { desc, valores };
    });
  }, [sheet, mapeamento, mesAtual]);

  const linhasComDescricao = linhasCalculadas.filter((l) => l.desc !== '');
  const temDescricaoMapeada = Object.values(mapeamento).includes('descricao');

  const irParaPreview = () => {
    setLinhasAtivas(linhasComDescricao.map(() => true));
    setEtapa('preview');
  };

  const confirmar = () => {
    const selecionadas = linhasComDescricao.filter((_, i) => linhasAtivas[i]);
    if (selecionadas.length === 0) return;
    api.importarLinhas(destino, selecionadas);
    onImportado();
  };

  return (
    <div className="border-t border-line2 bg-[#FAFBFC] p-3.5">
      <div className="mb-3 flex items-center justify-between">
        <Eyebrow>Importar planilha · {etapaLabel(etapa)}</Eyebrow>
        <button type="button" onClick={onClose} className="text-xs text-muted underline">
          cancelar
        </button>
      </div>

      {erro && <p className="mb-3 text-[12.5px] text-alarm">{erro}</p>}

      {etapa === 'upload' && (
        <div>
          <p className="mb-2 text-[13px] text-muted">
            Suba o arquivo .xlsx, .xls ou .csv da sua planilha. Nada é enviado para nenhum servidor nessa etapa — a leitura acontece
            aqui no navegador.
          </p>
          <input type="file" accept=".xlsx,.xls,.csv" onChange={onFile} disabled={carregando} className="text-[13px]" />
          {carregando && <p className="mt-2 text-[12.5px] text-muted">Lendo arquivo…</p>}
        </div>
      )}

      {etapa === 'aba' && workbook && (
        <div>
          <p className="mb-2 text-[13px] text-muted">Essa planilha tem várias abas. Qual delas você quer importar agora? (dá para repetir o processo para as outras depois.)</p>
          <div className="flex flex-wrap gap-2">
            {workbook.sheetNames.map((nome) => (
              <button
                key={nome}
                type="button"
                className={nome === nomeAba ? BTN : BTN_GHOST}
                onClick={() => {
                  setNomeAba(nome);
                  setEtapa('destino');
                }}
              >
                {nome}
              </button>
            ))}
          </div>
        </div>
      )}

      {etapa === 'destino' && sheet && (
        <DestinoStep destino={destino} setDestino={setDestino} onNext={() => setEtapa('mapear')} onBack={() => setEtapa(workbook && workbook.sheetNames.length > 1 ? 'aba' : 'upload')} />
      )}

      {etapa === 'mapear' && sheet && (
        <MapearStep
          sheet={sheet}
          mapeamento={mapeamento}
          setMapeamento={setMapeamento}
          podeAvancar={temDescricaoMapeada}
          onBack={() => setEtapa('destino')}
          onNext={irParaPreview}
        />
      )}

      {etapa === 'preview' && (
        <PreviewStep
          linhas={linhasComDescricao}
          ativas={linhasAtivas}
          setAtivas={setLinhasAtivas}
          onBack={() => setEtapa('mapear')}
          onConfirmar={confirmar}
        />
      )}
    </div>
  );
}

function etapaLabel(e: Etapa): string {
  return { upload: 'arquivo', aba: 'aba', destino: 'destino', mapear: 'colunas', preview: 'conferir' }[e];
}

function DestinoStep({
  destino,
  setDestino,
  onNext,
  onBack,
}: {
  destino: DestinoImportacao;
  setDestino: (d: DestinoImportacao) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  return (
    <div>
      <p className="mb-2 text-[13px] text-muted">Essas linhas são entradas (o que você recebe) ou despesas de uma das quatro funções?</p>
      <div className="mb-3 flex flex-wrap gap-2">
        <button type="button" className={destino.tipo === 'entrada' ? BTN : BTN_GHOST} onClick={() => setDestino({ tipo: 'entrada' })}>
          Entradas
        </button>
        <button
          type="button"
          className={destino.tipo === 'despesa' ? BTN : BTN_GHOST}
          onClick={() => setDestino({ tipo: 'despesa', bucket: 'manutencao', grupo: REFS[0].grupos[0] })}
        >
          Despesas
        </button>
      </div>

      {destino.tipo === 'despesa' && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <select
            className={SELECT_MINI}
            value={destino.bucket}
            onChange={(e) => {
              const bucket = e.target.value as BucketId;
              const ref = REFS.find((r) => r.id === bucket)!;
              setDestino({ tipo: 'despesa', bucket, grupo: ref.grupos[0] });
            }}
          >
            {REFS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nome}
              </option>
            ))}
          </select>
          <select
            className={SELECT_MINI}
            value={destino.grupo}
            onChange={(e) => setDestino({ ...destino, grupo: e.target.value })}
          >
            {REFS.find((r) => r.id === destino.bucket)!.grupos.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" className={BTN_GHOST} onClick={onBack}>
          Voltar
        </button>
        <button type="button" className={BTN} onClick={onNext}>
          Continuar
        </button>
      </div>
    </div>
  );
}

function MapearStep({
  sheet,
  mapeamento,
  setMapeamento,
  podeAvancar,
  onBack,
  onNext,
}: {
  sheet: ParsedSheet;
  mapeamento: Record<number, Papel>;
  setMapeamento: (m: Record<number, Papel>) => void;
  podeAvancar: boolean;
  onBack: () => void;
  onNext: () => void;
}) {
  const exemplo = sheet.rows[0] ?? [];
  return (
    <div>
      <p className="mb-2 text-[13px] text-muted">Diga o que cada coluna da sua planilha significa. Escolha uma coluna como "Descrição" e associe as demais aos meses (ou a "Valor (mês atual)" se a planilha não tiver uma coluna por mês).</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-[13px]">
          <thead>
            <tr>
              <th className="border-b border-line2 px-2 py-1.5 text-left font-medium text-muted2">Coluna</th>
              <th className="border-b border-line2 px-2 py-1.5 text-left font-medium text-muted2">Exemplo</th>
              <th className="border-b border-line2 px-2 py-1.5 text-left font-medium text-muted2">Significa</th>
            </tr>
          </thead>
          <tbody>
            {sheet.headers.map((h, i) => (
              <tr key={i} className="border-b border-line2 last:border-b-0">
                <td className="px-2 py-1.5 font-medium">{h}</td>
                <td className="px-2 py-1.5 text-muted">{String(exemplo[i] ?? '—')}</td>
                <td className="px-2 py-1.5">
                  <select
                    className={SELECT_MINI}
                    value={mapeamento[i] ?? 'ignorar'}
                    onChange={(e) => setMapeamento({ ...mapeamento, [i]: e.target.value as Papel })}
                  >
                    {OPCOES_PAPEL.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!podeAvancar && <p className="mt-2 text-[12.5px] text-warn">Escolha qual coluna é a "Descrição" para continuar.</p>}
      <div className="mt-3 flex gap-2">
        <button type="button" className={BTN_GHOST} onClick={onBack}>
          Voltar
        </button>
        <button type="button" className={BTN} disabled={!podeAvancar} onClick={onNext}>
          Ver prévia
        </button>
      </div>
    </div>
  );
}

function PreviewStep({
  linhas,
  ativas,
  setAtivas,
  onBack,
  onConfirmar,
}: {
  linhas: LinhaImportada[];
  ativas: boolean[];
  setAtivas: (a: boolean[]) => void;
  onBack: () => void;
  onConfirmar: () => void;
}) {
  const total = ativas.filter(Boolean).length;
  return (
    <div>
      <p className="mb-2 text-[13px] text-muted">Confira as {linhas.length} linhas encontradas. Desmarque as que não fazem sentido antes de importar.</p>
      <div className="max-h-80 overflow-y-auto overflow-x-auto rounded-lg border border-line2">
        <table className="w-full min-w-[420px] border-collapse text-[13px]">
          <thead>
            <tr className="sticky top-0 bg-[#FAFBFC]">
              <th className="border-b border-line2 px-2 py-1.5" />
              <th className="border-b border-line2 px-2 py-1.5 text-left font-medium text-muted2">Descrição</th>
              <th className="border-b border-line2 px-2 py-1.5 text-right font-medium text-muted2">Total</th>
            </tr>
          </thead>
          <tbody>
            {linhas.map((l, i) => {
              const totalLinha = MONTH_INDEXES.reduce((a, m) => a + (l.valores[m] ?? 0), 0);
              return (
                <tr key={i} className="border-b border-line2 last:border-b-0">
                  <td className="px-2 py-1">
                    <input
                      type="checkbox"
                      checked={ativas[i] ?? true}
                      onChange={(e) => {
                        const next = [...ativas];
                        next[i] = e.target.checked;
                        setAtivas(next);
                      }}
                    />
                  </td>
                  <td className="px-2 py-1">{l.desc}</td>
                  <td className="num px-2 py-1 text-right">{fmt0(totalLinha)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <button type="button" className={BTN_GHOST} onClick={onBack}>
          Voltar
        </button>
        <button type="button" className={BTN} disabled={total === 0} onClick={onConfirmar}>
          Importar {total > 0 ? `(${total})` : ''}
        </button>
      </div>
    </div>
  );
}
