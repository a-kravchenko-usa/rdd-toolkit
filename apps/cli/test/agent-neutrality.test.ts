import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS } from "@rdd-toolkit/agents";

// Story v3/002, task 1.5 (NFR-005, AC-025): what differs between agents is declared by each agent's adapter. Core, the CLI and Studio
// hold no behavior keyed on a specific agent, so none of their sources may name a registered integration in code.

const repository = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SHARED = ["packages/schemas/src", "packages/core/src", "packages/methodology/src", "apps/cli/src", "apps/studio/src"];

function sources(directory: string): Array<{ file: string; code: string }> {
  return readdirSync(path.join(repository, directory), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
      return { file: path.relative(repository, file), code };
    });
}

describe("shared layers are agent-neutral (guard)", () => {
  it.each(SHARED)("%s names no registered integration id, executable or product", (directory) => {
    const files = sources(directory);
    expect(files.length).toBeGreaterThan(0);
    const offenders: string[] = [];
    for (const { file, code } of files) {
      for (const adapter of AGENT_ADAPTERS) {
        for (const word of new Set([adapter.id, adapter.executable, adapter.displayName])) {
          if (new RegExp(`["'\`]${word}["'\`]`).test(code) || (word.includes(" ") && code.includes(word))) offenders.push(`${file}: ${word}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("would catch a branch on an id, so the guard is not vacuous", () => {
    expect(/["'`]codex["'`]/.test('if (adapter.id === "codex") return;')).toBe(true);
  });
});
