import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageClient } from "./document-wire.js";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio, treeSnapshot } from "./studio-helpers.js";
import { claimWire, launchWire } from "./terminal-wire.js";

/** Story v3/002: stand-ins for the supported agents' executables. They precede Node's own directory, which can hold a real agent. */
const TRIPWIRE_DIRECTORY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../tests/support/agent-tripwire/bin");

// Story v2/005, slice 12 (FR-044, AC-056; plan §9): project integrity across one run, the same with and without a `.git` directory. The shipped command runs against two copies of an
// initialized project (one has a `.git` directory), with a tripwire `git` first on PATH. A document is opened, edited and saved and the theme is chosen; Studio is then ended
// uncleanly (SIGKILL). The project differs before and after only by the saved document, the settings file and the foundation's instance state; `rdd validate` gives the same
// result before, during and after; behavior is identical in the two copies; no process named `git` ran. No browser, no real agent.

vi.setConfig({ testTimeout: 90_000 });
afterEach(cleanup);

interface Outcome {
  readonly root: string;
  readonly changed: string[];
  readonly validate: Array<{ code: number | null; stdout: string }>;
  readonly savedText: string;
  readonly settings: string;
  readonly tripwire: boolean;
}

/** The files whose line differs between two snapshots (added, removed or changed), by path; directories are compared by name, type and mode only. */
function changedPaths(before: string[], after: string[]): string[] {
  const key = (line: string): string => line.split("|")[0] ?? "";
  const volatile = (line: string): string => (line.split("|")[1] === "d" ? line.split("|").slice(0, 2).join("|") + "|" + (line.split("|")[3] ?? "") : line);
  const was = new Map(before.map((line) => [key(line), volatile(line)]));
  const now = new Map(after.map((line) => [key(line), volatile(line)]));
  return [...new Set([...was.keys(), ...now.keys()])].filter((name) => was.get(name) !== now.get(name)).sort();
}

async function run(withGit: boolean): Promise<Outcome> {
  const root = await initializedProject();
  const folder = path.join(root, "knowledge");
  writeFileSync(path.join(folder, "doc.md"), "# Doc\n\nOne line.\n");
  chmodSync(path.join(folder, "doc.md"), 0o664);
  if (withGit) {
    mkdirSync(path.join(root, ".git"));
    writeFileSync(path.join(root, ".git", "HEAD"), "ref: refs/heads/main\n");
  }
  const work = scratch("rdd-integrity-");
  const bin = path.join(work, "bin");
  mkdirSync(bin);
  const tripwire = path.join(work, "tripwire.log");
  const script = path.join(bin, "git");
  writeFileSync(script, `#!/bin/sh\necho git >> '${tripwire}'\nexit 97\n`);
  chmodSync(script, 0o755);
  const home = scratch("rdd-integrity-home-");
  const env = cleanEnv({ HOME: home, PATH: [bin, TRIPWIRE_DIRECTORY, path.dirname(process.execPath), "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(":") });
  const validate = async () => {
    const result = await exec(binPath, ["--cwd", root, "validate"], { env });
    return { code: result.code, stdout: result.stdout };
  };

  const before = treeSnapshot(root);
  const baseline = await validate();
  const instance = startStudio(root, ["--no-open"], { home, env: { PATH: env["PATH"] as string } });
  const port = await instance.port();
  const { wire } = await claimWire(port, await launchWire(await launchAddressOf(instance)));
  const client = new PageClient(wire);
  const session = await client.session("knowledge/doc.md");
  const during: Array<{ code: number | null; stdout: string }> = [await validate()];
  session.edit("# Doc\n\nOne line, edited.\n");
  await client.until(() => session.view().status.kind === "saved" && readFileSync(path.join(folder, "doc.md"), "utf8") === "# Doc\n\nOne line, edited.\n", "the save", 15_000);
  wire.send({ type: "settings-theme", id: 900, theme: "dark" });
  await client.until(() => wire.texts.some((message) => message["type"] === "settings-result" && message["id"] === 900), "the theme answer");
  during.push(await validate());
  instance.child.kill("SIGKILL");
  await instance.done;
  const after = await validate();
  return {
    root,
    changed: changedPaths(before, treeSnapshot(root)),
    validate: [baseline, ...during, after],
    savedText: readFileSync(path.join(folder, "doc.md"), "utf8"),
    settings: readFileSync(path.join(root, ".rdd", "local.json"), "utf8"),
    tripwire: existsSync(tripwire),
  };
}

describe("the project across one run, an uncleaned ending, and with and without .git (AC-056, FR-044)", () => {
  it("changes only the saved document, the settings file and the foundation's instance state; rdd validate is the same before, during and after; identical with a .git directory; no git process", async () => {
    const plain = await run(false);
    const withGit = await run(true);
    for (const outcome of [plain, withGit]) {
      expect(outcome.savedText).toBe("# Doc\n\nOne line, edited.\n");
      expect(outcome.settings).toBe('{\n  "studio": {\n    "theme": "dark"\n  }\n}\n');
      // the saved document, the settings file, and the foundation's instance state (the lock, which an uncleaned ending leaves); nothing else, no temporary
      expect(outcome.changed.filter((name) => name !== ".git" && !name.startsWith(".git/")), "changed beyond the allowed set").toEqual([".rdd/local.json", ".rdd/studio.lock", "knowledge/doc.md"]);
      expect(outcome.validate.every((result) => result.code === outcome.validate[0]?.code && result.stdout === outcome.validate[0]?.stdout), "rdd validate before, during (twice) and after").toBe(true);
      expect(outcome.tripwire, "no process named git was run").toBe(false);
    }
    expect(withGit.changed.filter((name) => name === ".git" || name.startsWith(".git/")), "the .git directory is untouched").toEqual([]);
    // the one line that names the project differs by construction (two temporary roots)
    const generic = (outcome: Outcome): string => (outcome.validate[0]?.stdout ?? "").split(outcome.root).join("<root>");
    expect(generic(withGit)).toBe(generic(plain));
    expect(withGit.savedText).toBe(plain.savedText);
    expect(withGit.settings).toBe(plain.settings);
  });
});
