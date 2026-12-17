import { describe, expect, it } from "vitest";
import { PROJECT_DIRECTORIES, isIntegrationId, isValidLogicalPath, listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import type { InstallableResource } from "@rdd-toolkit/core";
import { AGENT_ADAPTERS, agentIntegrationSources, describeInvocation, findAgentAdapter, listAgentAdapters } from "../src/index.js";
import type { AgentAdapter } from "../src/index.js";
import { testAdapter } from "./test-adapter.js";

async function distributed(): Promise<InstallableResource[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

const lower = (p: string): string => p.toLowerCase();
const insideReserved = (p: string): boolean => lower(p) === ".rdd" || lower(p).startsWith(".rdd/");

/** The conformance suite (AC-001): runs on every registered adapter and on the test-only one. */
function conformance(label: string, adapter: AgentAdapter, others: readonly AgentAdapter[]): void {
  describe(`conformance: ${label}`, () => {
    it("has a valid id, a display name and an executable name that is a single file name", () => {
      expect(isIntegrationId(adapter.id)).toBe(true);
      expect(adapter.displayName.trim()).not.toBe("");
      expect(adapter.displayName).not.toMatch(/[\r\n]/);
      expect(adapter.executable).toMatch(/^[A-Za-z0-9._-]+$/);
      expect(adapter.executable).not.toContain("/");
    });

    it("contributes valid, non-duplicate, case-distinct logical paths, none at or inside .rdd/, with every parent planned", async () => {
      const contribution = adapter.contribute(await distributed());
      const paths = [...contribution.directories, ...contribution.files.map((f) => f.path)];
      expect(paths.length).toBeGreaterThan(0);
      for (const p of paths) {
        expect(isValidLogicalPath(p), p).toBe(true);
        expect(insideReserved(p), p).toBe(false);
      }
      expect(new Set(paths).size).toBe(paths.length);
      expect(new Set(paths.map(lower)).size).toBe(paths.length);
      const known = new Set([...PROJECT_DIRECTORIES, ...contribution.directories]);
      for (const p of paths) {
        const parent = p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
        expect(parent === "" || known.has(parent), `${p} has an unplanned parent`).toBe(true);
      }
      for (const file of contribution.files) expect(file.content).toBeInstanceOf(Uint8Array);
    });

    it("is stable: the same input gives the same contribution, and the input is not modified", async () => {
      const resources = await distributed();
      const before = JSON.stringify(resources.map((r) => [r.path, Array.from(r.bytes)]));
      const first = adapter.contribute(resources);
      const second = adapter.contribute(resources);
      const view = (c: ReturnType<AgentAdapter["contribute"]>): unknown => ({
        directories: c.directories,
        files: c.files.map((f) => [f.path, f.kind, Array.from(f.content)]),
      });
      expect(view(first)).toEqual(view(second));
      expect(JSON.stringify(resources.map((r) => [r.path, Array.from(r.bytes)]))).toBe(before);
    });

    it("is disjoint from the core paths and from every other adapter's paths, case-insensitively", async () => {
      const resources = await distributed();
      const core = new Set([...PROJECT_DIRECTORIES, ...resources.filter((r) => r.kind !== "skill").map((r) => r.path)].map(lower));
      const mine = adapter.contribute(resources);
      const mineSet = [...mine.directories, ...mine.files.map((f) => f.path)].map(lower);
      for (const p of mineSet) expect(core.has(p), `${p} collides with a core path`).toBe(false);
      for (const other of others) {
        if (other === adapter) continue;
        const theirs = new Set([...other.contribute(resources).directories, ...other.contribute(resources).files.map((f) => f.path)].map(lower));
        for (const p of mineSet) expect(theirs.has(p), `${p} collides with ${other.id}`).toBe(false);
      }
    });

    it("has an optional unmanaged-file note that is pure, defined only for its own contribution and free of absolute paths", async () => {
      if (adapter.unmanagedNote === undefined) return;
      const own = adapter.contribute(await distributed());
      const ownPaths = new Set([...own.directories, ...own.files.map((f) => f.path)]);
      for (const p of ownPaths) {
        const note = adapter.unmanagedNote(p);
        expect(adapter.unmanagedNote(p), p).toBe(note);
        if (note !== undefined) {
          expect(note.trim(), p).not.toBe("");
          expect(note, p).not.toMatch(/[\r\n]/);
          expect(note, p).not.toMatch(/(^|[\s"'(])\/|~/);
        }
      }
      for (const foreign of ["", "not-in-the-contribution.md", "elsewhere/not-in-the-contribution.md"]) {
        if (!ownPaths.has(foreign)) expect(adapter.unmanagedNote(foreign), foreign).toBeUndefined();
      }
    });

    it("describes its invocation as pure data: equal across calls, no shell string, the prompt as exactly one argument", () => {
      const prompt = "a b  'c' \"d\"; $(x)\né";
      const a = describeInvocation(adapter, prompt);
      const b = describeInvocation(adapter, prompt);
      expect(a).toEqual(b);
      expect(a.executable).toBe(adapter.executable);
      expect(a.arguments.at(-1)).toBe(prompt);
      expect(a.arguments.filter((x) => x === prompt)).toHaveLength(1);
      expect(describeInvocation(adapter).arguments).toEqual([...adapter.invocation.fixedArguments]);
      expect(a.arguments).toEqual([...adapter.invocation.fixedArguments, ...adapter.invocation.promptPrefix, prompt]);
    });
  });
}

describe("the shipped registry (FR-002, AC-001)", () => {
  it("holds exactly claude-code and codex, frozen, and is the default of every registry function", () => {
    expect(AGENT_ADAPTERS.map((a) => a.id)).toEqual(["claude-code", "codex"]);
    expect(Object.isFrozen(AGENT_ADAPTERS)).toBe(true);
    expect(listAgentAdapters().map((a) => a.id)).toEqual(["claude-code", "codex"]);
    expect(findAgentAdapter("claude-code")?.executable).toBe("claude");
    expect(findAgentAdapter("test-agent")).toBeUndefined();
    expect(findAgentAdapter("Claude-Code")).toBeUndefined();
  });

  it("lists adapters sorted by id whatever the order given, and finds a supplied adapter through the seam only", () => {
    const supplied = [testAdapter("zeta"), testAdapter("alpha"), ...AGENT_ADAPTERS];
    expect(listAgentAdapters(supplied).map((a) => a.id)).toEqual(["alpha", "claude-code", "codex", "zeta"]);
    expect(findAgentAdapter("alpha", supplied)?.id).toBe("alpha");
    expect(findAgentAdapter("alpha")).toBeUndefined();
  });

  it("maps selected ids to Core integration sources and treats an unregistered id as a programming error", async () => {
    const sources = agentIntegrationSources(["claude-code"]);
    expect(sources.map((s) => s.id)).toEqual(["claude-code"]);
    const contribution = sources[0]?.contribute(await distributed());
    expect(contribution?.files.some((f) => f.path === "CLAUDE.md")).toBe(true);
    expect(() => agentIntegrationSources(["test-agent"])).toThrow(/no registered agent adapter/);
    expect(agentIntegrationSources(["test-agent"], [testAdapter()]).map((s) => s.id)).toEqual(["test-agent"]);
  });
});

const noted = testAdapter("noted-agent", {
  unmanagedNote: (p) => (p === ".noted-agent/commands/one.md" ? "this file is yours to keep in step" : undefined),
});
const everyone: AgentAdapter[] = [...AGENT_ADAPTERS, testAdapter(), testAdapter("other-agent"), noted];
for (const adapter of everyone) conformance(adapter.id, adapter, everyone);

describe("the optional unmanaged-file note (Story 005, PD-3)", () => {
  it("is optional: the test-only adapter omits it and still conforms", () => {
    expect(testAdapter().unmanagedNote).toBeUndefined();
    expect(noted.unmanagedNote?.(".noted-agent/commands/one.md")).toBe("this file is yours to keep in step");
    // Only an adapter that contributes a file of its own has such a file to explain: Claude Code has its pointer, Codex has none (Story v3/002).
    expect(AGENT_ADAPTERS.map((a) => [a.id, typeof a.unmanagedNote])).toEqual([["claude-code", "function"], ["codex", "undefined"]]);
  });
});

describe("the conformance suite detects a violation", () => {
  it("fails an adapter that collides with a core path or another adapter, so the suite is not vacuous", async () => {
    const resources = await distributed();
    const colliding = testAdapter("bad", { contribute: () => ({ directories: ["knowledge"], files: [] }) });
    const core = new Set(PROJECT_DIRECTORIES.map(lower));
    expect(colliding.contribute(resources).directories.some((d) => core.has(lower(d)))).toBe(true);
    const twin = testAdapter("twin", { contribute: testAdapter("test-agent").contribute });
    const mine = testAdapter("test-agent").contribute(resources).directories.map(lower);
    expect(twin.contribute(resources).directories.some((d) => mine.includes(lower(d)))).toBe(true);
  });
});

describe("the optional update-admission rule (Story 007, plan PD-1)", () => {
  it("is optional: the test-only adapter omits it, and a shipped adapter defines it exactly when it contributes a file of its own", async () => {
    expect(testAdapter().admits).toBeUndefined();
    expect(AGENT_ADAPTERS.map((a) => [a.id, typeof a.admits])).toEqual([["claude-code", "function"], ["codex", "undefined"]]);
    const resources = await distributed();
    for (const adapter of AGENT_ADAPTERS) {
      const own = adapter.contribute(resources).files.some((file) => file.kind !== "skill");
      expect(adapter.admits !== undefined, adapter.id).toBe(own);
    }
  });

  for (const adapter of AGENT_ADAPTERS.filter((candidate) => candidate.admits !== undefined)) {
    it(`${adapter.id}: only narrows: it never admits a skill, a path outside its own contribution or a path that is not valid`, async () => {
      const resources = await distributed();
      const contribution = adapter.contribute(resources);
      const own = new Set(contribution.files.map((f) => f.path));
      for (const file of contribution.files) {
        const decision = adapter.admits?.(file.path, file.kind);
        expect(typeof decision, file.path).toBe("boolean");
        if (decision === true) expect(file.kind, `${file.path} is admitted by rule, so it is not a skill`).not.toBe("skill");
      }
      for (const stranger of ["", "x", "../x", "knowledge/x.md", ".rdd/manifest.json", ".git/config", "a/b/c"]) {
        if (!own.has(stranger)) expect(adapter.admits?.(stranger, "template"), stranger).toBe(false);
      }
      for (const skill of resources.filter((r) => r.kind === "skill")) expect(adapter.admits?.(skill.path, "skill"), skill.path).toBe(false);
    });
  }

  it("passes through the shipped rule, and only when the adapter has one, in the integration source", async () => {
    const [shipped] = agentIntegrationSources(["claude-code"]);
    expect(typeof shipped?.admits).toBe("function");
    expect(agentIntegrationSources(["test-agent"], [testAdapter()])[0]?.admits).toBeUndefined();
    const custom = testAdapter("rule-agent", { admits: (p, k) => p === "x.md" && k === "template" });
    const [source] = agentIntegrationSources(["rule-agent"], [custom]);
    expect(source?.admits?.("x.md", "template")).toBe(true);
    expect(source?.admits?.("x.md", "skill")).toBe(false);
  });
});
