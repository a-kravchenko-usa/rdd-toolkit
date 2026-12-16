import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach } from "vitest";

const created: string[] = [];

afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
});

export function tempDir(prefix = "rdd-cli-init-"): string {
  const directory = realpathSync(mkdtempSync(path.join(os.tmpdir(), prefix)));
  created.push(directory);
  return directory;
}

export function write(root: string, relative: string, content: string | Uint8Array): void {
  const target = path.join(root, ...relative.split("/"));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

/** The bytes of a file for comparing two separate runs: only the `Created` day of the first version's hub is masked. */
export function maskCreatedDay(relative: string, bytes: Buffer): Buffer {
  if (relative.split(path.sep).join("/") !== "knowledge/ongoing/v1/v1.md") return bytes;
  return Buffer.from(bytes.toString("utf8").replace(/^(- \*\*Created:\*\* )[0-9]{4}-[0-9]{2}-[0-9]{2}$/m, "$1<day>"), "utf8");
}

/** Names, types, sizes, modes, modification times, link targets and content digests of a whole tree. */
export function snapshot(root: string): string[] {
  const out: string[] = [];
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory)) {
      const full = path.join(directory, entry);
      const stat = lstatSync(full);
      let extra = "";
      if (stat.isSymbolicLink()) extra = `->${readlinkSync(full)}`;
      else if (stat.isFile()) {
        try {
          extra = createHash("sha256").update(readFileSync(full)).digest("hex");
        } catch {
          extra = "unreadable";
        }
      }
      out.push(`${path.relative(root, full)}|${stat.isDirectory() ? "d" : stat.isFile() ? "f" : "o"}|${stat.size}|${stat.mode}|${stat.mtimeMs}|${extra}`);
      if (stat.isDirectory()) walk(full);
    }
  };
  walk(root);
  return out.sort();
}
