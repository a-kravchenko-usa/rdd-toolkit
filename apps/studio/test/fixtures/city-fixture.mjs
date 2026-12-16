#!/usr/bin/env node
// Story v2/008, plan §7.1: builds a SYNTHETIC project for the Product Owner's by-hand scenarios SC-001 to SC-006 (the city of the Fundamental knowledge). Test-only: it is not shipped
// and no automated test runs it. Usage:
//
//   node apps/studio/test/fixtures/city-fixture.mjs <empty-or-new-directory>
//
// It initializes the directory with the built CLI (`rdd init`, so run `npm run build` first), then writes the shapes below under `knowledge/fundamental/`. Every shape is VALID on
// the volume (plan C-2): no name is longer than 255 bytes of UTF-8, and no two entries share a path or differ only in letter case. The mode-000 folder is made last.
// Shapes that the volume cannot hold (a 300-character name, names that are not valid UTF-8, case-only pairs, the observation's 20,000-entry and 32-level bounds) are covered on
// model fixtures in `test/page/city.test.ts`, and the verification statement says which were checked on disk and which on models.
import { Buffer } from "node:buffer";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import console from "node:console";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const target = process.argv[2];
if (target === undefined) {
  console.error("usage: node apps/studio/test/fixtures/city-fixture.mjs <empty-or-new-directory>");
  process.exit(2);
}
const root = path.resolve(target);
if (existsSync(root) && readdirSync(root).length > 0) {
  console.error(`refusing: ${root} is not empty`);
  process.exit(2);
}
mkdirSync(root, { recursive: true });

const here = path.dirname(fileURLToPath(import.meta.url));
const cli = path.resolve(here, "../../../cli/bin/rdd.js");
const init = spawnSync(process.execPath, [cli, "init"], { cwd: root, encoding: "utf8" });
if (init.status !== 0) {
  console.error(`rdd init failed (exit ${init.status}); run \`npm run build\` first.\n${init.stdout}${init.stderr}`);
  process.exit(1);
}

// This fixture is about the Fundamental city: the first version `rdd init` registers in an empty directory is removed.
rmSync(path.join(root, "knowledge", "ongoing", "v1"), { recursive: true, force: true });

const fundamental = path.join(root, "knowledge", "fundamental");
const write = (relative, text = "# A synthetic document\n\nNothing here is real.\n") => {
  const file = path.join(fundamental, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};
const docs = (folder, count, prefix = "d") => {
  for (let i = 0; i < count; i++) write(`${folder}/${prefix}${String(i).padStart(2, "0")}.md`, `# ${folder} ${i}\n`);
};
mkdirSync(fundamental, { recursive: true });

// today's Fundamental: a README and four folders
write("README.md", "# Fundamental\n\nA synthetic project.\n");
docs("methodology", 2);
docs("product", 9);
docs("technical", 9);
docs("testing", 1);
write("technical/show-runners/nested.md", "# A folder named like the reserved one, but nested: a generic skyscraper.\n");

// the reserved folder directly in the root: the observation tower
docs("show-runners", 3, "r");

// volumes 0, 1, 5, 10 and 20 documents beneath a folder (some of them nested)
write("vol-00/note.txt", "no Markdown document here\n");
docs("vol-01", 1);
docs("vol-05/inner", 3);
docs("vol-05", 2, "o");
docs("vol-10", 10);
docs("vol-20/a/b", 12);
docs("vol-20", 8, "o");

// empty, markers only, unreadable (made last)
mkdirSync(path.join(fundamental, "empty"), { recursive: true });
write("markers-only/a.txt", "a\n");
write("markers-only/b.json", "{}\n");
write("locked/inside.md", "# unreachable once locked\n");

// ten levels deep, and one level of 1,000 entries
let chain = "chain";
for (let level = 1; level <= 10; level++) {
  chain += `/c${level}`;
  write(`${chain}/note.md`, `# level ${level}\n`);
}
for (let i = 0; i < 1000; i++) write(`wide/w${String(i).padStart(4, "0")}.md`, `# ${i}\n`);

// kinds of entry at the root
write("a.txt", "plain text\n");
write(".DS_Store", "not a real one\n");
write("X.MD", "# upper-case extension: not a Markdown document\n");
write("notes.md/inside.md", "# a folder named like a file\n");
symlinkSync("../ongoing", path.join(fundamental, "ln")); // a dangling link
spawnSync("mkfifo", [path.join(fundamental, "fifo")]);

// names
write(`${"n".repeat(251)}.md`); // 255 bytes: the longest name the volume allows
write("rtl\u202Ename.md");
write("line\nbreak.md");
write("ctl\u0001char.md");
write("pct%20#hash?.md");
write("ünïcode 文書.md");

// refusals of the document window
write(".env.md", "# a protected name\n");
write("big.md", `${"x".repeat(79)}\n`.repeat(30_000)); // above 2 MiB
writeFileSync(path.join(fundamental, "binary.md"), Buffer.from([0x23, 0x20, 0x00, 0x01, 0x02, 0x0a]));

chmodSync(path.join(fundamental, "locked"), 0o000);

console.log(`The synthetic project is ready: ${root}`);
console.log("Start Studio on it (after `npm run build`):");
console.log(`  cd ${JSON.stringify(root)} && node ${JSON.stringify(path.resolve(here, "../../../cli/bin/rdd.js"))} studio`);
console.log("Before deleting it: chmod 755 knowledge/fundamental/locked");
