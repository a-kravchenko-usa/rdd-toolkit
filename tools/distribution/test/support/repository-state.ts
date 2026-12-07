import { readFileSync, readdirSync, existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { sha256 } from "../../src/harness/util.js";
import { checkoutDir } from "./checkout.js";

/** Digests of the repository files that packaging and installation must never change. */
export function distributedSnapshot(): Record<string, string> {
  const files = ["LICENSE", "package.json", "apps/cli/package.json", "packages/methodology/manifest.json", "packages/methodology/version-ledger.json"];
  const resources = path.join(checkoutDir, "packages", "methodology", "resources");
  const found: Record<string, string> = {};
  for (const file of files) found[file] = sha256(readFileSync(path.join(checkoutDir, file)));
  for (const entry of readdirSync(resources, { recursive: true, withFileTypes: true })) {
    if (entry.isFile() && entry.name !== ".DS_Store") {
      const file = path.join(entry.parentPath, entry.name);
      found[path.relative(checkoutDir, file)] = sha256(readFileSync(file));
    }
  }
  return found;
}

/** The names of the real home directory's visible top-level entries (read-only). */
export function realHomeNames(): string[] {
  const home = os.homedir();
  return existsSync(home) ? readdirSync(home).filter((name) => !name.startsWith(".") && name !== "Library").sort() : [];
}
