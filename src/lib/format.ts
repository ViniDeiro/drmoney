const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
const BRL0 = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

export const fmt = (n: number | string | null | undefined): string => BRL.format(Number(n) || 0);
export const fmt0 = (n: number | string | null | undefined): string => BRL0.format(Number(n) || 0);

export const pctTxt = (n: number | string | null | undefined): string =>
  (Number(n) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';

/**
 * Interpreta texto digitado em pt-BR como número. Vírgula é sempre decimal.
 * Sem vírgula, um único ponto seguido de 3 dígitos é separador de milhar
 * ("12.000" = doze mil); qualquer outro caso de ponto único é decimal
 * ("12.5" = doze e meio).
 */
export function parseNum(s: number | string | null | undefined): number {
  if (typeof s === 'number') return s;
  if (!s) return 0;
  let t = String(s).replace(/[^\d,.-]/g, '');
  if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.');
  } else {
    const pontos = (t.match(/\./g) || []).length;
    if (pontos > 1 || (pontos === 1 && /\.\d{3}$/.test(t))) t = t.replace(/\./g, '');
  }
  const n = parseFloat(t);
  return Number.isNaN(n) ? 0 : n;
}
