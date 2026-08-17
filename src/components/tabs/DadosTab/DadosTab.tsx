import { useRef, useState, type ChangeEvent } from 'react';
import { Card } from '@/components/ui/Card';
import { Eyebrow } from '@/components/ui/Eyebrow';
import { Kpi } from '@/components/ui/Kpi';
import { ArmedButton } from '@/components/fields/ArmedButton';
import { BTN, BTN_GHOST } from '@/components/ui/styles';
import { ImportWizard } from '@/components/tabs/DadosTab/ImportWizard';
import { gerarCsv } from '@/lib/csv';
import { baixarArquivo } from '@/lib/download';
import { rendaAno } from '@/lib/calculations';
import { fmt0 } from '@/lib/format';
import { Store } from '@/lib/storage';
import type { DrMoneyApi } from '@/hooks/useDrMoneyState';
import type { AppState, YearData } from '@/types';

export function DadosTab({ S, D, api }: { S: AppState; D: YearData; api: DrMoneyApi }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [mostrarImportador, setMostrarImportador] = useState(false);

  const onImportChange = (ev: ChangeEvent<HTMLInputElement>) => {
    const f = ev.target.files?.[0];
    if (f) api.importar(f);
    ev.target.value = '';
  };

  return (
    <Card title="Seus dados" right={<Eyebrow>gravando em: {Store.modo}</Eyebrow>}>
      <div className="grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi eyebrow="Anos abertos" value={Object.keys(S.anos).length} sub={Object.keys(S.anos).sort().join(' · ')} />
        <Kpi eyebrow="Linhas de despesa" value={D.itens.length} />
        <Kpi eyebrow="Fontes de entrada" value={D.entradas.length} />
        <Kpi eyebrow={`Entradas de ${S.anoAtivo}`} value={fmt0(rendaAno(D))} />
      </div>
      <div className="flex flex-wrap items-center gap-2.5 border-t border-line2 bg-[#FAFBFC] px-3 py-2.5">
        <button type="button" className={BTN} onClick={() => setMostrarImportador((v) => !v)}>
          {mostrarImportador ? 'Fechar importador' : 'Importar planilha (Excel/CSV)'}
        </button>
        <button type="button" className={BTN_GHOST} onClick={() => baixarArquivo(JSON.stringify(S, null, 2), 'Dr_Money_backup.json', 'application/json')}>
          Baixar backup (JSON)
        </button>
        <button type="button" className={BTN_GHOST} onClick={() => baixarArquivo(gerarCsv(S), `Dr_Money_${S.anoAtivo}.csv`, 'text/csv;charset=utf-8')}>
          Exportar planilha (CSV)
        </button>
        <button type="button" className={BTN_GHOST} onClick={() => fileRef.current?.click()}>
          Restaurar backup
        </button>
        <ArmedButton rotulo={`Zerar valores de ${S.anoAtivo}`} confirmacao="Confirmar: apagar os valores" onConfirmar={api.zerarAno} />
        <ArmedButton
          rotulo="Recomeçar do zero"
          className="rounded-md border border-[#F0C9C3] bg-transparent px-3.5 py-1.5 font-[family-name:var(--font-data)] text-[11.5px] tracking-wider text-alarm uppercase hover:bg-[#FBECEA]"
          confirmacao="Confirmar: apagar tudo"
          onConfirmar={api.resetTudo}
        />
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImportChange} />
      </div>

      {mostrarImportador && (
        <ImportWizard
          api={api}
          mesAtual={S.mes}
          onClose={() => setMostrarImportador(false)}
          onImportado={() => setMostrarImportador(false)}
        />
      )}

      <p className="p-3.5 text-[12.5px] leading-normal text-muted">
        O backup em JSON guarda tudo: regra, pessoas, metas, todos os anos e o histórico de fechamentos. O CSV exporta o ano ativo no
        formato da matriz, com uma coluna por mês. <strong>Zerar valores</strong> apaga os números do ano ativo e mantém as linhas e
        os tetos. O importador de planilha lê o arquivo aqui no seu navegador — nada é enviado a lugar nenhum nessa etapa.
      </p>
    </Card>
  );
}
