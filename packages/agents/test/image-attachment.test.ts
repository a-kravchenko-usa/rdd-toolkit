import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS, AGENT_DESCRIPTORS, offeredAgent } from "../src/index.js";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Story v2.1/011 (plan 2.1, FR-001, FR-021): the optional adapter declaration that makes a terminal eligible for image attachments.
describe("The image attachment declaration", () => {
  it("is declared by exactly Claude Code and Codex, in the closed shape", () => {
    const declaring = AGENT_ADAPTERS.filter((adapter) => adapter.invocation.imageAttachment !== undefined).map((adapter) => adapter.id);
    expect(declaring).toEqual(["claude-code", "codex"]);
    for (const adapter of AGENT_ADAPTERS) expect(adapter.invocation.imageAttachment).toEqual({ delivery: "path-per-paste" });
  });

  it("is the same data on the descriptor and on the adapter, and is frozen", () => {
    for (const descriptor of AGENT_DESCRIPTORS) {
      const adapter = AGENT_ADAPTERS.find((candidate) => candidate.id === descriptor.id);
      expect(descriptor.invocation.imageAttachment).toEqual(adapter?.invocation.imageAttachment);
      expect(Object.isFrozen(descriptor.invocation.imageAttachment)).toBe(true);
    }
  });

  it("carries no argument, flag, path or setting: one key, one fixed word", () => {
    for (const { invocation } of AGENT_ADAPTERS) {
      expect(Object.keys(invocation.imageAttachment ?? {})).toEqual(["delivery"]);
      expect(JSON.stringify(invocation.imageAttachment)).toBe('{"delivery":"path-per-paste"}');
    }
  });

  it("changes neither the command line of a session nor what the page is offered for an agent", () => {
    for (const descriptor of AGENT_DESCRIPTORS) {
      expect(Object.keys(offeredAgent(descriptor, []))).not.toContain("imageAttachment");
      expect(JSON.stringify(offeredAgent(descriptor, []))).not.toContain("path-per-paste");
    }
  });

  it("is named in the invocation contract and in nothing that executes", () => {
    const contract = readFileSync(path.join(packageRoot, "src", "invocation.ts"), "utf8");
    expect(contract).toMatch(/imageAttachment\?: \{ delivery: "path-per-paste" \}/);
    for (const file of ["claude-code-invocation.ts", "codex-invocation.ts"]) {
      const code = readFileSync(path.join(packageRoot, "src", file), "utf8");
      expect([...code.matchAll(/imageAttachment/g)].length, `${file} declares it once`).toBe(1);
    }
  });
});
