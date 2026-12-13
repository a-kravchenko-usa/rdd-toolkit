// Story v2/010: puts the fixture agent into a `bin` directory as `claude`: a /bin/sh script that execs this very Node by its absolute path,
// so it needs no PATH of its own. Test-only.
import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { URL, fileURLToPath } from "node:url";

const agent = fileURLToPath(new URL("./fixture-agent.mjs", import.meta.url));
const quoted = (value) => `'${value.replaceAll("'", "'\\''")}'`;

export function installFixtureAgent(bin) {
  mkdirSync(bin, { recursive: true });
  const file = path.join(bin, "claude");
  writeFileSync(file, `#!/bin/sh\nRDD_FIXTURE_BIN=${quoted(bin)}\nexport RDD_FIXTURE_BIN\nexec ${quoted(process.execPath)} ${quoted(agent)} "$@"\n`);
  chmodSync(file, 0o755);
  return file;
}
