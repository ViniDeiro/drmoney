import { useCallback, useEffect, useMemo, useState } from 'react';
import { alocadoAno, rendaAno, saldoCaixa, saldoProtecao, zeros } from '@/lib/calculations';
import { nid } from '@/lib/id';
import { regraDe } from '@/lib/regra';
import { estadoInicial, migrar } from '@/lib/state';
import { useToast } from '@/hooks/useToast';
import type { AppState, BucketConfig, BucketId, Entrada, Item, MonthIndex, Modo, Pessoa, RegraKey, Titular, YearData } from '@/types';

const SAVE_DEBOUNCE_MS = 600;

export interface LinhaImportada {
  desc: string;
  valores: Partial<Record<MonthIndex, number>>;
}

export type DestinoImportacao = { tipo: 'entrada' } | { tipo: 'despesa'; bucket: BucketId; grupo: string };

export interface DrMoneyApi {
  addItem: (args: { bucket: BucketId; grupo: string; desc: string }) => void;
  editItem: (id: string, campos: Partial<Item>) => void;
  delItem: (id: string) => void;
  addEntrada: (desc: string) => void;
  editEntrada: (id: string, campos: Partial<Entrada>) => void;
  delEntrada: (id: string) => void;
  importarLinhas: (destino: DestinoImportacao, linhas: LinhaImportada[]) => void;
  setAbertura: (campos: Partial<Pick<YearData, 'caixaInicial' | 'protecaoInicial'>>) => void;
  zerarAno: () => void;
  setMeta: (v: number) => void;
  setRegra: (k: RegraKey) => void;
  setCustom: (ref: BucketId, campos: Partial<BucketConfig>) => void;
  setPessoa: (quem: Titular, nome: string) => void;
  setModo: (modo: Modo) => void;
  setMes: (mes: MonthIndex) => void;
  irParaAno: (ano: number) => void;
  fecharAno: () => void;
  importar: (file: File) => void;
  resetTudo: () => void;
}

/**
 * O banco (via /api/state) é a fonte de verdade — carregado ao autenticar e
 * salvo a cada alteração, com debounce. Sem cache local: usar o app exige
 * estar online, em troca de acessar os mesmos dados de qualquer aparelho.
 */
export function useDrMoneyState() {
  const [S, setS] = useState<AppState | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState<string | null>(null);
  const { mensagem: aviso, notificar } = useToast();

  useEffect(() => {
    let vivo = true;
    fetch('/api/state')
      .then((r) => {
        if (!r.ok) throw new Error('falha ao carregar');
        return r.json();
      })
      .then((data: { state: AppState | null }) => {
        if (!vivo) return;
        setS(data.state ?? estadoInicial());
      })
      .catch(() => {
        if (!vivo) return;
        setErroCarregar('Não consegui carregar seus dados agora. Verifique sua conexão e recarregue a página.');
      })
      .finally(() => {
        if (vivo) setCarregando(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  /* grava a cada alteração, com debounce — o servidor é a fonte de verdade */
  useEffect(() => {
    if (!S) return;
    const t = setTimeout(() => {
      fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(S),
      }).catch(() => notificar('Não consegui salvar agora — confira sua conexão.'));
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [S, notificar]);

  const atualizar = useCallback((fn: (p: AppState) => AppState) => {
    setS((prev) => (prev ? fn(prev) : prev));
  }, []);

  const mutarAno = useCallback(
    (fn: (D: YearData, S: AppState) => YearData) => {
      atualizar((prev) => {
        const D = prev.anos[prev.anoAtivo];
        if (!D) return prev;
        return { ...prev, anos: { ...prev.anos, [prev.anoAtivo]: fn(D, prev) } };
      });
    },
    [atualizar],
  );

  const api = useMemo<DrMoneyApi>(
    () => ({
      addItem: ({ bucket, grupo, desc }) =>
        mutarAno((D) => ({
          ...D,
          itens: [...D.itens, { id: nid(), bucket, grupo, desc, teto: 0, rateio: 'prop', pagador: 'conjunta', valores: zeros() }],
        })),

      editItem: (id, campos) => mutarAno((D) => ({ ...D, itens: D.itens.map((i) => (i.id === id ? { ...i, ...campos } : i)) })),

      delItem: (id) => mutarAno((D) => ({ ...D, itens: D.itens.filter((i) => i.id !== id) })),

      addEntrada: (desc) =>
        mutarAno((D) => ({
          ...D,
          entradas: [...D.entradas, { id: nid(), desc, tipo: 'salario', titular: 'p1', valores: zeros() }],
        })),

      editEntrada: (id, campos) => mutarAno((D) => ({ ...D, entradas: D.entradas.map((e) => (e.id === id ? { ...e, ...campos } : e)) })),

      delEntrada: (id) => mutarAno((D) => ({ ...D, entradas: D.entradas.filter((e) => e.id !== id) })),

      importarLinhas: (destino, linhas) => {
        mutarAno((D) => {
          if (destino.tipo === 'entrada') {
            const novas: Entrada[] = linhas.map((l) => ({
              id: nid(),
              desc: l.desc,
              tipo: 'outro',
              titular: 'p1',
              valores: { ...zeros(), ...l.valores },
            }));
            return { ...D, entradas: [...D.entradas, ...novas] };
          }
          const novos: Item[] = linhas.map((l) => ({
            id: nid(),
            bucket: destino.bucket,
            grupo: destino.grupo,
            desc: l.desc,
            teto: 0,
            rateio: 'prop',
            pagador: 'conjunta',
            valores: { ...zeros(), ...l.valores },
          }));
          return { ...D, itens: [...D.itens, ...novos] };
        });
        notificar(`${linhas.length} lançamento(s) importado(s) da planilha.`);
      },

      setAbertura: (campos) => mutarAno((D) => ({ ...D, ...campos })),

      zerarAno: () => {
        mutarAno((D) => ({
          ...D,
          itens: D.itens.map((i) => ({ ...i, valores: zeros() })),
          entradas: D.entradas.map((e) => ({ ...e, valores: zeros() })),
        }));
        notificar('Valores zerados. As linhas e os tetos ficaram.');
      },

      setMeta: (v) => atualizar((p) => ({ ...p, metaProtecao: v })),
      setRegra: (k) => atualizar((p) => ({ ...p, regra: k })),
      setCustom: (ref, campos) => atualizar((p) => ({ ...p, custom: { ...p.custom, [ref]: { ...(p.custom[ref] || { pct: 0 }), ...campos } } })),
      setPessoa: (quem, nome) => atualizar((p) => ({ ...p, pessoas: { ...p.pessoas, [quem]: { nome } as Pessoa } })),
      setModo: (modo) => atualizar((p) => ({ ...p, modo })),
      setMes: (mes) => atualizar((p) => ({ ...p, mes })),

      irParaAno: (ano) =>
        atualizar((p) => {
          if (p.anos[ano]) return { ...p, anoAtivo: ano };
          const base = p.anos[p.anoAtivo];
          const novo: YearData = {
            caixaInicial: 0,
            protecaoInicial: 0,
            fechado: false,
            entradas: base.entradas.map((e) => ({ ...e, id: nid(), valores: zeros() })),
            itens: base.itens.map((i) => ({ ...i, id: nid(), valores: zeros() })),
          };
          return { ...p, anoAtivo: ano, anos: { ...p.anos, [ano]: novo } };
        }),

      /** Fecha o ano ativo, transporta caixa e colchão para o ano seguinte. */
      fecharAno: () => {
        atualizar((p) => {
          const ano = p.anoAtivo;
          const D = p.anos[ano];
          const prox = ano + 1;
          const refs = regraDe(p);
          const caixaFinal = saldoCaixa(D, 12, refs);
          const protecaoFinal = saldoProtecao(D, 12);
          const existente = p.anos[prox];
          const novoProx: YearData = existente
            ? { ...existente, caixaInicial: caixaFinal, protecaoInicial: protecaoFinal }
            : {
                caixaInicial: caixaFinal,
                protecaoInicial: protecaoFinal,
                fechado: false,
                entradas: D.entradas.map((e) => ({ ...e, id: nid(), valores: zeros() })),
                itens: D.itens.map((i) => ({ ...i, id: nid(), valores: zeros() })),
              };
          const historico = [
            ...p.historico.filter((h) => h.ano !== ano),
            { ano, entradas: rendaAno(D), alocado: alocadoAno(D, refs), caixaFinal, protecaoFinal, fechadoEm: new Date().toISOString() },
          ].sort((a, b) => a.ano - b.ano);
          return {
            ...p,
            anoAtivo: prox,
            mes: 1,
            historico,
            anos: { ...p.anos, [ano]: { ...D, fechado: true }, [prox]: novoProx },
          };
        });
        notificar('Ano fechado. Caixa e colchão transportados.');
      },

      importar: (file) => {
        const r = new FileReader();
        r.onload = () => {
          try {
            const o = migrar(JSON.parse(String(r.result)));
            if (!o) throw new Error('formato');
            setS(o);
            notificar('Backup restaurado.');
          } catch {
            notificar('Arquivo inválido. Use um backup gerado aqui.');
          }
        };
        r.readAsText(file);
      },

      resetTudo: () => {
        setS(estadoInicial());
        notificar('Recomeçado do zero.');
      },
    }),
    [atualizar, mutarAno, notificar],
  );

  return { S, api, aviso, carregando, erroCarregar };
}
