import { describe, expect, it } from "vitest";
import { COMMAND_IDS, COMMAND_TARGETS, findAgentAdapter, isCommandId, needsText } from "../src/index.js";
import type { AgentAdapter } from "../src/index.js";

// Story v3/010, slice 3 (FR-020; AC-027): the methodology command `rdd-rename-version` is one of the fixed set that Studio can send, takes a version as its target, and both adapters compose
// it with their own rule. Whether the Skill is installed in a project is Studio's availability question (apps/studio), not this contract's.

const claude = findAgentAdapter("claude-code") as AgentAdapter;
const codex = findAgentAdapter("codex") as AgentAdapter;

describe("the command contract with /rdd-rename-version", () => {
  it("lists ten commands, the new one last, and recognizes it", () => {
    expect(COMMAND_IDS).toHaveLength(10);
    expect(COMMAND_IDS.at(-1)).toBe("rdd-rename-version");
    expect(isCommandId("rdd-rename-version")).toBe(true);
    expect(isCommandId("rdd-rename")).toBe(false);
  });

  it("takes a version as its only target, and refuses a blank text from the page like the other commands whose target is not a Story", () => {
    expect(COMMAND_TARGETS["rdd-rename-version"]).toEqual(["version"]);
    expect(needsText("version")).toBe(true);
  });

  it("is composed by the Claude Code adapter as a slash command with the text as given", () => {
    expect(claude.invocation.commandPrompt?.("rdd-rename-version", "v3 to v2.1")).toBe("/rdd-rename-version v3 to v2.1");
  });

  it("is composed by the Codex adapter as a mention of the project's Skill file with the text as given", () => {
    const skillPath = ".agents/skills/rdd-rename-version/SKILL.md";
    const prompt = codex.invocation.commandPrompt?.("rdd-rename-version", "v3 to v2.1", { root: "/project", skillPath });
    expect(prompt).toBe(`[$rdd-rename-version](/project/${skillPath}) v3 to v2.1`);
  });
});
