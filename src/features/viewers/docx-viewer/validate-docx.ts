const MAX_DOCX_BYTES = 25 * 1024 * 1024;
const MAX_ZIP_ENTRIES = 2_000;
const MAX_UNCOMPRESSED_BYTES = 100 * 1024 * 1024;

const ZIP_EOCD_SIGNATURE = 0x06054b50;
const ZIP_CEN_SIGNATURE = 0x02014b50;
const ZIP_EOCD_MIN_BYTES = 22;
const ZIP_CEN_FIXED_BYTES = 46;
const ZIP_MAX_COMMENT_BYTES = 65_535;
const ZIP64_COUNT_SENTINEL = 0xffff;
const ZIP64_SIZE_SENTINEL = 0xffffffff;

const OLE2_MAGIC = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1] as const;

export const DOCX_LIMITS = {
  maxFileBytes: MAX_DOCX_BYTES,
  maxZipEntries: MAX_ZIP_ENTRIES,
  maxUncompressedBytes: MAX_UNCOMPRESSED_BYTES,
} as const;

function hasPrefix(bytes: Uint8Array, prefix: readonly number[]): boolean {
  if (bytes.length < prefix.length) return false;
  return prefix.every((value, index) => bytes[index] === value);
}

function isZipHeader(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  const isLocalFile = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  const isEmptyZip = bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x05 && bytes[3] === 0x06;
  return isLocalFile || isEmptyZip;
}

function findEocdOffset(view: DataView, byteLength: number): number {
  const earliest = Math.max(0, byteLength - ZIP_EOCD_MIN_BYTES - ZIP_MAX_COMMENT_BYTES);
  for (let offset = byteLength - ZIP_EOCD_MIN_BYTES; offset >= earliest; offset -= 1) {
    if (view.getUint32(offset, true) === ZIP_EOCD_SIGNATURE) return offset;
  }
  return -1;
}

interface ArchiveSummary {
  hasContentTypes: boolean;
  hasWordXml: boolean;
  totalUncompressed: number;
}

function inspectCentralDirectory(bytes: Uint8Array): ArchiveSummary {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocdOffset = findEocdOffset(view, bytes.byteLength);
  if (eocdOffset === -1) throw new Error("This .docx archive appears damaged.");

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const centralSize = view.getUint32(eocdOffset + 12, true);
  const centralOffset = view.getUint32(eocdOffset + 16, true);

  if (totalEntries === ZIP64_COUNT_SENTINEL || centralSize === ZIP64_SIZE_SENTINEL || centralOffset === ZIP64_SIZE_SENTINEL) {
    throw new Error("This document is too large to preview safely.");
  }
  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new Error("This document contains too many embedded files to preview safely.");
  }
  if (centralOffset + centralSize > bytes.byteLength) {
    throw new Error("This .docx archive appears damaged.");
  }

  const decoder = new TextDecoder("utf-8", { fatal: false });
  let cursor = centralOffset;
  let totalUncompressed = 0;
  let hasContentTypes = false;
  let hasWordXml = false;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + ZIP_CEN_FIXED_BYTES > bytes.byteLength || view.getUint32(cursor, true) !== ZIP_CEN_SIGNATURE) {
      throw new Error("This .docx archive appears damaged.");
    }
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const nextCursor = cursor + ZIP_CEN_FIXED_BYTES + nameLen + extraLen + commentLen;
    if (nextCursor > bytes.byteLength) throw new Error("This .docx archive appears damaged.");

    if (uncompressedSize === ZIP64_SIZE_SENTINEL) {
      throw new Error("This document expands past 100 MB and cannot be previewed safely.");
    }
    totalUncompressed += uncompressedSize;
    if (totalUncompressed > MAX_UNCOMPRESSED_BYTES) {
      throw new Error("This document expands past 100 MB and cannot be previewed safely.");
    }

    const entryName = decoder.decode(bytes.subarray(cursor + ZIP_CEN_FIXED_BYTES, cursor + ZIP_CEN_FIXED_BYTES + nameLen)).toLowerCase();
    if (entryName === "[content_types].xml") hasContentTypes = true;
    if (entryName === "word/document.xml" || (entryName.startsWith("word/") && entryName.endsWith(".xml"))) {
      hasWordXml = true;
    }
    cursor = nextCursor;
  }

  return { hasContentTypes, hasWordXml, totalUncompressed };
}

/** Validates raw .docx bytes before decompression to block corrupt files, legacy .doc, and zip bombs. */
export function validateDocxBytes(buffer: ArrayBuffer): void {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) {
    throw new Error("The file is empty.");
  }
  if (bytes.byteLength > MAX_DOCX_BYTES) {
    throw new Error("This document is larger than 25 MB and cannot be previewed.");
  }
  if (hasPrefix(bytes, OLE2_MAGIC)) {
    throw new Error("This looks like an older .doc or password-protected file. Save it as an unprotected .docx to preview.");
  }
  if (!isZipHeader(bytes)) {
    throw new Error("This file is not a valid .docx document.");
  }

  const summary = inspectCentralDirectory(bytes);
  if (!summary.hasContentTypes || !summary.hasWordXml) {
    throw new Error("This file does not contain Word document content.");
  }
}
