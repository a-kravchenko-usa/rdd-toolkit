// Installs the quick pre-push gate into this clone: writes a small stub to the clone's own hooks folder that runs the
// version-controlled `.githooks/pre-push`. It changes no Git configuration, never overwrites a hook that is not its own
// stub, and works in a linked worktree. Run it with `npm run hooks:install` (it also runs on `npm install`).
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const MARK = "# rdd-toolkit quick pre-push gate stub (managed by .githooks/install.mjs)";
const STUB = `#!/bin/sh
${MARK}
hook="$(git rev-parse --show-toplevel)/.githooks/pre-push"
[ -x "$hook" ] || exit 0
exec "$hook" "$@"
`;
const quiet = process.argv.includes("--quiet");
const say = (text) => { if (!quiet) console.log(text); };

let hooks;
try {
  hooks = path.resolve(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-path", "hooks"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim());
} catch {
  say("hooks:install: not a Git checkout (or Git is unavailable); nothing installed.");
  process.exit(0);
}
const custom = (() => { try { return execFileSync("git", ["config", "--get", "core.hooksPath"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return ""; } })();
if (custom !== "") say(`hooks:install: core.hooksPath is set to "${custom}"; the stub is written to ${hooks}, which Git does not read while that setting exists. Nothing in your configuration was changed.`);

const target = path.join(hooks, "pre-push");
if (existsSync(target) && !readFileSync(target, "utf8").includes(MARK)) {
  console.error(`hooks:install: ${target} already exists and is not this gate's stub; it was left untouched. Call .githooks/pre-push from it to enable the gate.`);
  process.exit(quiet ? 0 : 1);
}
mkdirSync(hooks, { recursive: true });
writeFileSync(target, STUB);
chmodSync(target, 0o755);
say(`hooks:install: pre-push gate active (${target}).`);
