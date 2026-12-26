/**
 * XLSX OOXML 워크북 변환 어댑터 (`exceljs` 동적 로딩).
 * BetterOffice XLSX 0.6.1 SDK가 런타임 명령으로 노출하지 않는
 * 틀 고정(XLSX-341~344), 자동 필터(XLSX-255/260), 열 정렬(XLSX-251/252/254),
 * 인쇄 페이지 설정(XLSX-353/356)을 실제 SpreadsheetML에 반영한다.
 */

export type XlsxTransformAction =
  | { kind: "freeze"; mode: "topRow" | "firstColumn" | "none" }
  | { kind: "autoFilter"; enabled: boolean }
  | { kind: "sortColumn"; colIndex: number; direction: "asc" | "desc"; hasHeader?: boolean }
  | { kind: "pageSetup"; orientation: "landscape" | "portrait"; fitToWidth: 0 | 1 };

function colIndexToLetter(index: number): string {
  let n = Math.max(1, index);
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function comparableCellValue(val: unknown): number | string {
  if (val === null || val === undefined) return "";
  if (typeof val === "number") return val;
  if (typeof val === "boolean") return val ? 1 : 0;
  if (val instanceof Date) return val.getTime();
  if (typeof val === "object") {
    const obj = val as { result?: unknown; text?: unknown };
    if (obj.result !== undefined) return comparableCellValue(obj.result);
    if (typeof obj.text === "string") return obj.text;
  }
  return String(val);
}

export async function transformXlsxWorkbook(
  bytes: Uint8Array,
  action: XlsxTransformAction,
  sheetIndex = 0,
): Promise<Uint8Array> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const input = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  await wb.xlsx.load(input as ArrayBuffer);

  const ws = wb.worksheets[sheetIndex] ?? wb.worksheets[0];
  if (!ws) throw new Error("변환할 워크시트를 찾을 수 없습니다.");

  if (action.kind === "freeze") {
    if (action.mode === "topRow") {
      ws.views = [{ state: "frozen", ySplit: 1 }];
    } else if (action.mode === "firstColumn") {
      ws.views = [{ state: "frozen", xSplit: 1 }];
    } else {
      ws.views = [{ state: "normal" }];
    }
  } else if (action.kind === "autoFilter") {
    if (action.enabled) {
      const colCount = Math.max(1, ws.columnCount || 5);
      ws.autoFilter = `A1:${colIndexToLetter(colCount)}1`;
    } else {
      ws.autoFilter = undefined;
    }
  } else if (action.kind === "sortColumn") {
    const hasHeader = action.hasHeader ?? true;
    const startRow = hasHeader ? 2 : 1;
    const lastRow = ws.rowCount;
    const maxCol = Math.max(action.colIndex, ws.columnCount);

    if (lastRow >= startRow) {
      const rowsData: Array<{ key: number | string; values: unknown[] }> = [];
      for (let r = startRow; r <= lastRow; r++) {
        const row = ws.getRow(r);
        const vals: unknown[] = [];
        let hasAny = false;
        for (let c = 1; c <= maxCol; c++) {
          const v = row.getCell(c).value;
          if (v !== null && v !== undefined && v !== "") hasAny = true;
          vals.push(v);
        }
        if (!hasAny) continue;
        rowsData.push({
          key: comparableCellValue(vals[action.colIndex - 1]),
          values: vals,
        });
      }

      const dir = action.direction === "asc" ? 1 : -1;
      rowsData.sort((a, b) => {
        if (typeof a.key === "number" && typeof b.key === "number") {
          return (a.key - b.key) * dir;
        }
        return String(a.key).localeCompare(String(b.key), "ko", { numeric: true }) * dir;
      });

      for (let i = 0; i < rowsData.length; i++) {
        const targetRow = ws.getRow(startRow + i);
        const vals = rowsData[i].values;
        for (let c = 1; c <= maxCol; c++) {
          targetRow.getCell(c).value = vals[c - 1] as never;
        }
        targetRow.commit();
      }
    }
  } else if (action.kind === "pageSetup") {
    ws.pageSetup = {
      ...ws.pageSetup,
      orientation: action.orientation,
      fitToPage: action.fitToWidth === 1,
      fitToWidth: action.fitToWidth,
      fitToHeight: 0,
    };
  }

  const out = await wb.xlsx.writeBuffer();
  return new Uint8Array(out);
}
