import * as XLSX from "xlsx";

const TEXT_SHEET_EXTENSIONS = ["csv", "tsv", "txt"];

export function isTextSheet(fileName: string): boolean {
  const extension = fileName.split(".").pop()?.toLowerCase() ?? "";
  return TEXT_SHEET_EXTENSIONS.includes(extension);
}

function hasBytes(view: Uint8Array, ...expected: number[]): boolean {
  return expected.every((byte, index) => view[index] === byte);
}

export function decodeText(bytes: ArrayBuffer): string {
  const view = new Uint8Array(bytes);
  if (hasBytes(view, 0xff, 0xfe)) return new TextDecoder("utf-16le").decode(view.subarray(2));
  if (hasBytes(view, 0xfe, 0xff)) return new TextDecoder("utf-16be").decode(view.subarray(2));
  const withoutBom = hasBytes(view, 0xef, 0xbb, 0xbf) ? view.subarray(3) : view;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(withoutBom);
  } catch {
    return new TextDecoder("windows-1252").decode(withoutBom);
  }
}

export function readWorkbook(bytes: ArrayBuffer, fileName: string, maxRows: number): XLSX.WorkBook {
  const options = { sheetRows: maxRows, cellHTML: false, cellFormula: false };
  if (isTextSheet(fileName)) return XLSX.read(decodeText(bytes), { ...options, type: "string" });
  return XLSX.read(bytes, { ...options, type: "array" });
}
