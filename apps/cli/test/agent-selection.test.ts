import { describe, expect, it } from "vitest";
import { isRddFailure } from "@rdd-toolkit/core";
import type { RddFailure } from "@rdd-toolkit/core";
import { parseAgentSelection } from "../src/commands/agent-selection.js";

function usage(value: string, supported = ["claude-code"]): string {
  try {
    parseAgentSelection(value, supported);
  } catch (error) {
    expect(isRddFailure(error)).toBe(true);
    expect((error as RddFailure).category).toBe("usage");
    return (error as RddFailure).message;
  }
  throw new Error(`expected a usage error for ${JSON.stringify(value)}`);
}

describe("parseAgentSelection (FR-008, AC-004)", () => {
  it("accepts the supported id, and several ids in the order given", () => {
    expect(parseAgentSelection("claude-code", ["claude-code"])).toEqual(["claude-code"]);
    expect(parseAgentSelection("zeta,alpha", ["alpha", "zeta"])).toEqual(["zeta", "alpha"]);
  });

  it("rejects an empty value, naming the cause", () => {
    expect(usage("")).toBe('option "--agent" requires at least one integration id');
  });

  it("rejects an empty element anywhere, before it judges any id", () => {
    for (const value of ["a,,b", ",claude-code", "claude-code,", ",", "claude-code,,claude-code"]) {
      expect(usage(value), value).toBe('option "--agent" contains an empty integration id');
    }
  });

  it("rejects a duplicate id", () => {
    expect(usage("claude-code,claude-code")).toBe('integration id "claude-code" was specified more than once');
  });

  it("rejects an unknown id, uppercase letters and surrounding spaces, listing the supported ids", () => {
    for (const value of ["unknown", "Claude-Code", " claude-code", "claude-code ", "claude_code", "claude-code,other", "claude code"]) {
      expect(usage(value), value).toMatch(/^unknown integration id ".*"; supported: claude-code$/);
    }
    expect(usage("Claude-Code")).toBe('unknown integration id "Claude-Code"; supported: claude-code');
    expect(usage("x", ["a", "b"])).toBe('unknown integration id "x"; supported: a, b');
  });

  it("never trims, folds case or deduplicates silently", () => {
    expect(() => parseAgentSelection("CLAUDE-CODE", ["claude-code"])).toThrow();
    expect(() => parseAgentSelection("claude-code,claude-code", ["claude-code"])).toThrow();
  });
});
