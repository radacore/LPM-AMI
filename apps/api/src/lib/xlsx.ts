import ExcelJS from 'exceljs';
import { BadRequestError } from '@/common/errors/app-error';

const MAX_XLSX_BYTES = 5 * 1024 * 1024; // 5 MB

export interface XlsxColumnDef {
  header: string;
  key: string;
  width?: number;
}

export interface ExtraSheetDef {
  name: string;
  columns: XlsxColumnDef[];
  rows: Record<string, string | number | null>[];
}

export async function buildWorkbookBuffer(
  sheetName: string,
  columns: XlsxColumnDef[],
  rows: Record<string, string | number | null>[],
  extraSheets?: ExtraSheetDef[],
): Promise<Uint8Array> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Qalibra SPMI';
  wb.created = new Date();

  const addStyledSheet = (
    name: string,
    cols: XlsxColumnDef[],
    dataRows: Record<string, string | number | null>[],
  ) => {
    const ws = wb.addWorksheet(name);
    ws.columns = cols.map((c) => ({
      header: c.header,
      key: c.key,
      width: c.width ?? 22,
    }));

    const headerRow = ws.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF15804D' },
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
    headerRow.height = 24;

    ws.views = [{ state: 'frozen', ySplit: 1 }];

    for (const r of dataRows) {
      const added = ws.addRow(r);
      added.alignment = { vertical: 'top', wrapText: true };
    }
  };

  addStyledSheet(sheetName, columns, rows);

  if (extraSheets) {
    for (const extra of extraSheets) {
      addStyledSheet(extra.name, extra.columns, extra.rows);
    }
  }

  const arrBuf = await wb.xlsx.writeBuffer();
  return new Uint8Array(arrBuf);
}

function cellToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  if (typeof val === 'object') {
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText
        .map((t) => t.text)
        .join('')
        .trim();
    }
    if ('text' in val && typeof val.text === 'string') {
      return val.text.trim();
    }
    if ('result' in val && val.result !== undefined && val.result !== null) {
      return String(val.result).trim();
    }
  }
  return String(val).trim();
}

function normalizeHeader(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export interface ParsedXlsxRow {
  rowNumber: number;
  data: Record<string, string>;
}

export async function parseXlsxFile(file: File): Promise<ParsedXlsxRow[]> {
  if (!file || file.size === 0) {
    throw new BadRequestError('File Excel (.xlsx) wajib dipilih');
  }
  if (file.size > MAX_XLSX_BYTES) {
    throw new BadRequestError('Ukuran file maksimal 5 MB');
  }
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    throw new BadRequestError('Format file harus .xlsx (Microsoft Excel)');
  }

  const arrayBuffer = await file.arrayBuffer();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(arrayBuffer);

  const ws = wb.worksheets[0];
  if (!ws) {
    throw new BadRequestError('File Excel tidak memiliki worksheet');
  }

  const headers: string[] = [];
  const headerRow = ws.getRow(1);
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber] = normalizeHeader(cellToString(cell.value));
  });

  if (headers.filter(Boolean).length === 0) {
    throw new BadRequestError('Baris header (baris 1) tidak ditemukan');
  }

  const parsed: ParsedXlsxRow[] = [];
  ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const obj: Record<string, string> = {};
    let hasValue = false;
    row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
      const key = headers[colNumber];
      if (!key) return;
      const str = cellToString(cell.value);
      if (str !== '') hasValue = true;
      obj[key] = str;
    });
    if (hasValue) {
      parsed.push({ rowNumber, data: obj });
    }
  });

  if (parsed.length === 0) {
    throw new BadRequestError('Tidak ada baris data yang ditemukan di file Excel');
  }

  return parsed;
}
