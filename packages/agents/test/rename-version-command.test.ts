import { describe, expect, it } from "vitest";
import { COMMAND_IDS, COMMAND_TARGETS, findAgentAdapter, isCommandId, needsText } from "../src/index.js";
import type { AgentAdapter } from "../src/index.js";

// Story v3/010, slice 3 (FR-020; AC-027): the methodology command `rdd-rename-version` is one of the fixed set that Studio can send, takes a version as its target, and both adapters compose
// it with their own rule. Whether the Skill is installed in a project is Studio's availability question (apps/studio), not this contract's.

const claude = findAgentAdapter("claude-code") as AgentAdapter;
const codex = findAgentAdapter("codex") as AgentAdapter;

describe("the command contract with /rdd-rename-version", () => {
  it("lists twelve commands since Story v3.1/005, this one last, and recognizes it", () => {
    expect(COMMAND_IDS).toHaveLength(12);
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

it("a defect report takes the version it is about, and nothing else (Story v3.1.1/004, FR-005)", () => {
  expect(COMMAND_TARGETS["rdd-fix"]).toEqual(["version"]);
  expect(needsText("version", "rdd-fix")).toBe(true);
});

describe("the command contract with a Superstory's two commands (Story v3.1/005, FR-021 to FR-023)", () => {
  it("takes a Superstory for both, a `stories/` folder for a new one, and a Superstory for a new Story in it", () => {
    for (const id of ["rdd-superstory", "rdd-sync-superstory"]) expect(isCommandId(id)).toBe(true);
    expect(COMMAND_TARGETS["rdd-superstory"]).toEqual(["superstory", "stories"]);
    expect(COMMAND_TARGETS["rdd-sync-superstory"]).toEqual(["superstory"]);
    expect(COMMAND_TARGETS["rdd-specify"]).toEqual(["stories", "story", "superstory"]);
    for (const id of ["rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile"] as const) expect(COMMAND_TARGETS[id], id).toEqual(["story"]);
  });

  it("needs no further text for what is done to a Superstory, and some for a new Story in it and for a new one", () => {
    expect([needsText("superstory", "rdd-superstory"), needsText("superstory", "rdd-sync-superstory"), needsText("superstory", "rdd-specify"), needsText("stories", "rdd-superstory"), needsText("story")]).toEqual([false, false, true, true, false]);
  });

  it("is composed by both adapters with their own rule", () => {
    const path = "knowledge/ongoing/v2/stories/004-game";
    for (const id of ["rdd-superstory", "rdd-sync-superstory"] as const) {
      expect(claude.invocation.commandPrompt?.(id, path)).toBe(`/${id} ${path}`);
      const skillPath = `.agents/skills/${id}/SKILL.md`;
      expect(codex.invocation.commandPrompt?.(id, path, { root: "/project", skillPath })).toBe(`[$${id}](/project/${skillPath}) ${path}`);
    }
  });
});
