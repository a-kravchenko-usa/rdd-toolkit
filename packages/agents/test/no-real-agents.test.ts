import { accessSync, constants, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS, detectAgents } from "../src/index.js";

// Story v3/002, task 1.1: the automated tests must not be able to run an AI agent installed on the machine.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const tripwire = path.join(repository, "tests", "support", "agent-tripwire", "bin");
/** The names that must never resolve to a real program. Listed here, and checked against the registry below. */
const NAMES = ["claude", "codex"];

function resolve(name: string, searchPath: string): string | undefined {
  for (const entry of searchPath.split(path.delimiter)) {
    if (!path.isAbsolute(entry)) continue;
    const candidate = path.join(entry, name);
    try {
      accessSync(candidate, constants.X_OK);
      if (statSync(candidate).isFile()) return candidate;
    } catch {
      /* not here */
    }
  }
  return undefined;
}

describe("no real agent can be reached from a test (guard)", () => {
  it.each(NAMES)("`%s` resolves to the stand-in on the inherited search path", (name) => {
    expect(resolve(name, process.env["PATH"] ?? "")).toBe(path.join(tripwire, name));
  });

  it("covers the executable of every registered adapter", () => {
    for (const adapter of AGENT_ADAPTERS) expect(NAMES).toContain(adapter.executable);
  });

  it("detection with its default search path reaches the stand-ins, which refuse to run", async () => {
    const { results } = await detectAgents();
    expect(results.length).toBe(AGENT_ADAPTERS.length);
    for (const result of results) expect(result).toMatchObject({ state: "not-usable", reason: "the version query failed" });
  });

  it.each(["apps/cli", "apps/studio", "packages/agents", "tools/distribution"])("%s loads the stand-ins before its tests", (workspace) => {
    expect(readFileSync(path.join(repository, workspace, "vitest.config.ts"), "utf8")).toContain("tests/support/no-real-agents.mjs");
  });

  it("no test or harness puts Node's own directory on a search path ahead of the stand-ins: that directory can hold a real agent", () => {
    const offenders: string[] = [];
    for (const directory of ["apps/cli/test", "apps/studio/test"]) {
      for (const entry of readdirSync(path.join(repository, directory), { recursive: true, withFileTypes: true })) {
        if (!entry.isFile() || !/\.(ts|tsx|mts|mjs)$/.test(entry.name)) continue;
        const file = path.join(entry.parentPath, entry.name);
        for (const line of readFileSync(file, "utf8").split("\n")) {
          if (/PATH/.test(line) && /dirname\(process\.execPath\)/.test(line) && !/TRIPWIRE_DIRECTORY/.test(line)) offenders.push(`${path.relative(repository, file)}: ${line.trim()}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
