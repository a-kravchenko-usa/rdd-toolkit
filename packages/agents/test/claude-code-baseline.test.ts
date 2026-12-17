import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { initializeProject } from "@rdd-toolkit/core";
import { afterEach, describe, expect, it } from "vitest";
import { agentIntegrationSources, describeInvocation, describeSessionInvocation, findAgentAdapter } from "../src/index.js";
import type { AgentAdapter, SessionRequest } from "../src/index.js";

// Story v3/002, task 1.2 (AC-024, NFR-006): what the Claude Code integration produces, compared with what it produced before the
// Codex integration was added. The fixture was captured from the unmodified sources at revision b1ee83d. A difference here is a
// change of Claude Code's behavior: it is never resolved by capturing the fixture again.

const golden = JSON.parse(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "claude-code-baseline.json"), "utf8")) as Record<string, unknown> & {
  sessions: Record<string, unknown>;
  commandPrompts: Record<string, unknown>;
};

const adapter = findAgentAdapter("claude-code") as AgentAdapter;
const id = "11111111-2222-4333-8444-555555555555";
const session = (request: Omit<SessionRequest, "prompt" | "identity">, mode: "start" | "resume" = "start") =>
  describeSessionInvocation(adapter, { prompt: "/rdd-plan x", identity: { mode, id }, ...request });

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("Claude Code is unchanged (baseline)", () => {
  it("installs the same files with the same bytes, and writes the same manifest", async () => {
    const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-golden-")));
    roots.push(root);
    const result = await initializeProject({ root, toolkitVersion: "0.0.0", integrationSources: agentIntegrationSources(["claude-code"]) });
    expect(result.status).toBe("initialized");
    const files: Record<string, string> = {};
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (entry.isFile()) files[path.relative(root, path.join(entry.parentPath, entry.name))] = createHash("sha256").update(readFileSync(path.join(entry.parentPath, entry.name))).digest("hex");
    }
    expect(files).toEqual(golden["files"]);
    expect(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")).toBe(golden["manifest"]);
  });

  it("starts with the same argument lists, with and without a prompt", () => {
    expect(describeInvocation(adapter)).toEqual(golden["start"]);
    expect(describeInvocation(adapter, "/rdd-plan  keep  these spaces")).toEqual(golden["startWithPrompt"]);
    expect(adapter.invocation.refusePrompt("update") ?? null).toBe(golden["refusedSingleWord"]);
  });

  it.each(Object.keys(golden.commandPrompts))("composes the same prompt for %s", (command) => {
    expect([adapter.invocation.commandPrompt?.(command, ""), adapter.invocation.commandPrompt?.(command, "some  text\nsecond line")]).toEqual(golden.commandPrompts[command]);
  });

  it("starts new and continued sessions with the same argument lists", () => {
    expect(session({})).toEqual(golden.sessions["newDefault"]);
    expect(session({}, "resume")).toEqual(golden.sessions["continued"]);
  });

  it("passes the same arguments for every model and effort", () => {
    expect(["opus", "sonnet", "haiku"].map((model) => session({ model }))).toEqual(golden.sessions["models"]);
    expect(["low", "medium", "high", "max"].map((effort) => session({ effort }))).toEqual(golden.sessions["efforts"]);
    expect(session({ model: "opus", effort: "high" })).toEqual(golden.sessions["both"]);
  });

  it("declares the same choices and the same effort control", () => {
    expect(adapter.invocation.sessionChoices).toEqual(golden["sessionChoices"]);
    expect(adapter.invocation.effortChange).toEqual(golden["effortChange"]);
  });
});
