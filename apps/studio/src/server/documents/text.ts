import { languageOf } from "../../shared/languages.js";
import type { Language } from "../../shared/languages.js";

// Story v2/005, plan §2.2: pure analysis of the bytes a read returned. Nothing is changed: the bytes are delivered exactly as they are.

import type { LineEnding } from "../../shared/documents.js";
export type { LineEnding };

export type TextAnalysis =
  | { readonly valid: true; readonly bom: boolean; readonly lineEnding: LineEnding; /** Mixed endings or a lone carriage return: the text cannot be edited faithfully (FR-016). */ readonly faithful: boolean }
  | { readonly valid: false };

const STRICT = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/** Strict UTF-8, no NUL; the byte-order mark; the line-ending style (U+2028 and friends are not line endings, EC-18). */
export function analyzeText(bytes: Uint8Array): TextAnalysis {
  if (bytes.includes(0)) return { valid: false };
  try {
    STRICT.decode(bytes);
  } catch {
    return { valid: false };
  }
  const bom = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  let crlf = 0;
  let lf = 0;
  let loneCr = 0;
  for (let index = 0; index < bytes.length; index++) {
    const byte = bytes[index];
    if (byte === 0x0d) {
      if (bytes[index + 1] === 0x0a) {
        crlf++;
        index++;
      } else loneCr++;
    } else if (byte === 0x0a) lf++;
  }
  const lineEnding: LineEnding = crlf > 0 && lf === 0 ? "crlf" : lf > 0 && crlf === 0 ? "lf" : crlf === 0 && lf === 0 ? "none" : "lf";
  return { valid: true, bom, lineEnding, faithful: loneCr === 0 && !(crlf > 0 && lf > 0) };
}

/** The language a file is highlighted in, from its last path segment. */
export const languageOfPath = (segments: readonly string[]): Language => languageOf(segments[segments.length - 1] ?? "");
