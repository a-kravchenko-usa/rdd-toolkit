import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * The bootstrap procedure's canonical source, read from the repository (Story 009, plan section
 * 4.5.10 item 8). This module names no methodology file.
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const procedurePath = path.join(path.dirname(path.dirname(path.dirname(here))), "docs", "preparing-an-existing-project.md");

export const BEGIN = "<!-- rdd-preparation-record-format:begin -->";
export const END = "<!-- rdd-preparation-record-format:end -->";

export function readProcedure(): string {
  return readFileSync(procedurePath, "utf8");
}

/** The delimited preparation-record format block of a text, markers included, or `undefined`. */
export function formatBlock(text: string): string | undefined {
  const start = text.indexOf(BEGIN);
  const end = text.indexOf(END);
  if (start < 0 || end < start || text.indexOf(BEGIN, start + 1) >= 0) return undefined;
  return text.slice(start, end + END.length);
}
