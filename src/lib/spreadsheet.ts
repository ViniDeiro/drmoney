export interface ParsedSheet {
  headers: string[];
  rows: Array<Array<string | number>>;
}

export interface ParsedWorkbook {
  sheetNames: string[];
  sheets: Record<string, ParsedSheet>;
}

/**
 * Lê um .xlsx/.xls/.csv inteiramente no navegador — o arquivo do cliente
 * nunca é enviado a lugar nenhum, só os lançamentos que ele confirmar no
 * assistente de importação. Carrega a lib de parsing sob demanda para não
 * pesar no bundle inicial do app.
 */
export async function parseSpreadsheet(file: File): Promise<ParsedWorkbook> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: false });

  const sheets: Record<string, ParsedSheet> = {};
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name];
    const matrix = XLSX.utils.sheet_to_json<Array<string | number>>(ws, {
      header: 1,
      blankrows: false,
      defval: '',
    });
    const [headerRow, ...dataRows] = matrix;
    const headers = (headerRow ?? []).map((h, i) => {
      const t = String(h ?? '').trim();
      return t || `Coluna ${i + 1}`;
    });
    sheets[name] = {
      headers,
      rows: dataRows
        .filter((r) => r.some((cell) => String(cell ?? '').trim() !== ''))
        .map((r) => headers.map((_, i) => r[i] ?? '')),
    };
  }

  return { sheetNames: wb.SheetNames, sheets };
}
