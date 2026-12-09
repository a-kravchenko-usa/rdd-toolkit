import { lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// The page and its assets (FR-021, FR-022; plan §4.5): the files of Studio's own built page, listed once at
// startup and held in memory under their exact URL paths. A request is looked up byte for byte, without
// decoding, so traversal, encodings, backslashes and NUL simply do not match; nothing outside the table
// is ever opened. Only regular files are loaded (a link is ignored), and no directory listing exists.
// These are the Toolkit's own files, never project files.

export interface Asset {
  readonly body: Buffer;
  readonly contentType: string;
}

export type AssetTable = ReadonlyMap<string, Asset>;

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

/** The directory of the built page: next to the server's own modules, so the same code works in the repository and in the installed package. */
export function pageDirectory(): string {
  return fileURLToPath(new URL("../page/", import.meta.url));
}

const MAX_DEPTH = 4;
const MAX_FILES = 64;

/** Lists the page directory once and loads its regular files. A missing `index.html` means the installation lacks its page. */
export function loadAssets(directory: string = pageDirectory()): AssetTable {
  const table = new Map<string, Asset>();
  const walk = (current: string, relative: string, depth: number): void => {
    for (const name of readdirSync(current).sort()) {
      const full = path.join(current, name);
      const stats = lstatSync(full);
      const key = relative === "" ? name : `${relative}/${name}`;
      if (stats.isDirectory() && depth < MAX_DEPTH) walk(full, key, depth + 1);
      else if (stats.isFile() && table.size < MAX_FILES) {
        const url = key === "index.html" ? "/" : `/${key}`;
        table.set(url, { body: readFileSync(full), contentType: TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream" });
      }
      // Links and anything else are not served.
    }
  };
  walk(directory, "", 0);
  if (!table.has("/")) throw new Error("the Studio page is missing: no index.html");
  return table;
}

/** The URL path of a request target: everything before the query, as received (never decoded). */
export function pathOf(target: string): string {
  const query = target.indexOf("?");
  return query === -1 ? target : target.slice(0, query);
}
