import path from "node:path";
import { describe, expect, it } from "vitest";
import { fromStoragePath, isMethodologyVersion, isValidLogicalPath, methodologyLocation, toStoragePath } from "../src/index.js";

const VALID_PATHS = [
  "a",
  "a.md",
  "File_Name-1.md",
  "dir/file.md",
  ".hidden",
  ".hidden/file",
  "a/.b/c.d/e",
  "a/b/c/d/e/f/g/h/i/j/k.md",
  "9",
  "a.",
  "a..b",
  ".claude/skills/specify/SKILL.md",
  "DEVELOPMENT_METHODOLOGY.md",
  "name_with_underscore",
];

// Every syntax case of AC-011, plus further boundary cases.
const INVALID_PATHS: Array<[string, unknown]> = [
  ["parent segment at the start", "../AGENTS.md"],
  ["parent segment in the middle", "a/../AGENTS.md"],
  ["parent segments climbing out", ".claude/skills/../../AGENTS.md"],
  ["absolute path", "/etc/passwd"],
  ["absolute path with a drive", "C:/x"],
  ["backslash separator", "a\\b"],
  ["backslash parent segment", "..\\AGENTS.md"],
  ["empty string", ""],
  ["NUL", "a\u0000b"],
  ["trailing NUL", "a\u0000"],
  ["control character", "a\u0001b"],
  ["newline", "a\nb"],
  ["trailing newline", "a\n"],
  ["tab", "a\tb"],
  ["percent-encoded separator, lowercase", "a%2fb"],
  ["percent-encoded separator, uppercase", "a%2Fb"],
  ["percent-encoded parent", "%2e%2e/a"],
  ["current directory", "."],
  ["parent directory", ".."],
  ["current-directory segment", "./a"],
  ["empty segment", "a//b"],
  ["trailing separator", "a/"],
  ["leading separator", "/a"],
  ["space", "a b"],
  ["leading space", " a"],
  ["non-ASCII", "é"],
  ["non-ASCII in a segment", "dir/café.md"],
  ["segment starting with an underscore", "_a"],
  ["nested segment starting with an underscore", "a/_b"],
  ["segment starting with a dash", "-a"],
  ["a bare dot-dot-dot-free segment of dots", "a/../b"],
  ["double leading dot", "..a"],
  ["colon", "a:b"],
  ["wildcard", "a*"],
  ["undefined", undefined],
  ["a number", 1],
  ["null", null],
  ["an array", ["a"]],
];

describe("isValidLogicalPath", () => {
  it.each(VALID_PATHS)("accepts %s", (value) => {
    expect(isValidLogicalPath(value)).toBe(true);
  });

  it.each(INVALID_PATHS)("rejects %s", (_name, value) => {
    expect(isValidLogicalPath(value)).toBe(false);
  });
});

describe("isMethodologyVersion", () => {
  it.each(["1.0.0", "0.0.0", "10.20.30", "1.0.10", "0.1.0"])("accepts %s", (value) => {
    expect(isMethodologyVersion(value)).toBe(true);
  });

  it.each(["1", "1.0", "v1.0.0", "1.0.0-rc.1", "1.0.0+build", "01.0.0", "1.00.0", "1.0.00", "", " 1.0.0", "1.0.0 ", "1.0.0\n", "1.0.0.0", "1.x.0", "-1.0.0", "1.0.-1", ".1.0"])(
    "rejects %j",
    (value) => {
      expect(isMethodologyVersion(value)).toBe(false);
    },
  );

  it("rejects values that are not strings", () => {
    for (const value of [undefined, null, 1, 1.0, {}, ["1.0.0"]]) expect(isMethodologyVersion(value)).toBe(false);
  });
});

describe("storage mapping", () => {
  it("maps leading dots to underscores and appends the suffix, keeping the directory structure", () => {
    expect(toStoragePath("a")).toBe("a.resource");
    expect(toStoragePath("dir/file.md")).toBe("dir/file.md.resource");
    expect(toStoragePath("DEVELOPMENT_METHODOLOGY.md")).toBe("DEVELOPMENT_METHODOLOGY.md.resource");
    expect(toStoragePath(".claude/skills/specify/SKILL.md")).toBe("_claude/skills/specify/SKILL.md.resource");
    expect(toStoragePath(".hidden")).toBe("_hidden.resource");
    expect(toStoragePath("a/.b/c")).toBe("a/_b/c.resource");
  });

  it("refuses to map an invalid logical path", () => {
    for (const [, value] of INVALID_PATHS) expect(() => toStoragePath(value as string)).toThrow(RangeError);
  });

  it("round-trips every valid path", () => {
    for (const logical of VALID_PATHS) {
      const stored = toStoragePath(logical);
      expect(fromStoragePath(stored), logical).toBe(logical);
    }
  });

  it("is injective: different logical paths never share a stored name", () => {
    const candidates = [
      ...VALID_PATHS,
      "_claude/x",
      "claude/x",
      ".claude/x",
      "x.resource",
      "x",
      ".x",
      "x/.y",
      "x/y",
      "a.resource.resource",
    ].filter((p) => isValidLogicalPath(p));
    const stored = new Map<string, string>();
    for (const logical of candidates) {
      const name = toStoragePath(logical);
      expect(stored.get(name), `${logical} collides with ${stored.get(name)}`).toBeUndefined();
      stored.set(name, logical);
    }
    expect(stored.size).toBe(new Set(candidates).size);
  });

  it.each([
    ["no suffix", "AGENTS.md"],
    ["a dot-directory", ".claude/x.resource"],
    ["a dot-file", ".x.resource"],
    ["an empty name", ".resource"],
    ["an empty name in a directory", "a/.resource"],
    ["an underscore-only segment", "_/x.resource"],
    ["a doubled underscore", "__x.resource"],
    ["a parent segment", "../x.resource"],
    ["an empty segment", "a//b.resource"],
    ["a trailing separator", "a.resource/"],
    ["a leading separator", "/a.resource"],
    ["a backslash", "a\\b.resource"],
    ["an empty string", ""],
    ["a different suffix", "a.resources"],
    ["a space", "a b.resource"],
    ["a non-ASCII name", "é.resource"],
  ])("does not decode %s", (_name, stored) => {
    expect(fromStoragePath(stored)).toBeUndefined();
  });

  it("does not decode values that are not strings", () => {
    expect(fromStoragePath(undefined as unknown as string)).toBeUndefined();
    expect(fromStoragePath(1 as unknown as string)).toBeUndefined();
  });
});

// The patterns that agents auto-discover (plan section 1.2). The tools guard repeats the check
// on every stored file of the real distributed copy.
const AUTO_DISCOVERED_FILE_NAMES = [
  "agents.md",
  "agent.md",
  "claude.md",
  "claude.local.md",
  "gemini.md",
  "skill.md",
  "copilot-instructions.md",
  ".cursorrules",
  ".windsurfrules",
  ".clinerules",
];
const AUTO_DISCOVERED_DIRECTORIES = [".claude", ".cursor", ".gemini", ".codex", ".github", ".agents", ".windsurf", ".roo", ".kiro", ".continue"];

function matchesAutoDiscovery(storedPath: string): boolean {
  const segments = storedPath.split("/");
  const fileName = (segments[segments.length - 1] ?? "").toLowerCase();
  if (AUTO_DISCOVERED_FILE_NAMES.includes(fileName) || fileName.endsWith(".mdc")) return true;
  return segments.slice(0, -1).some((segment) => AUTO_DISCOVERED_DIRECTORIES.includes(segment.toLowerCase()));
}

describe("inertness of stored names", () => {
  const logicalPaths = [
    "AGENTS.md",
    "AGENT.md",
    "CLAUDE.md",
    "CLAUDE.local.md",
    "GEMINI.md",
    "SKILL.md",
    ".github/copilot-instructions.md",
    "copilot-instructions.md",
    ".cursorrules",
    ".windsurfrules",
    ".clinerules",
    "rules/example.mdc",
    "example.mdc",
    ".claude/skills/specify/SKILL.md",
    ".cursor/rules/a.md",
    ".gemini/commands/a.md",
    ".codex/a.md",
    ".github/a.md",
    ".agents/a.md",
    ".windsurf/a.md",
    ".roo/a.md",
    ".kiro/a.md",
    ".continue/a.md",
    "DEVELOPMENT_METHODOLOGY.md",
  ];

  it("recognizes the auto-discovery patterns in their original form (the check itself works)", () => {
    for (const logical of logicalPaths.slice(0, 22)) expect(matchesAutoDiscovery(logical), logical).toBe(true);
  });

  it("never produces a stored name that matches an auto-discovery pattern", () => {
    for (const logical of logicalPaths) {
      const stored = toStoragePath(logical);
      expect(matchesAutoDiscovery(stored), stored).toBe(false);
    }
  });

  it("ends every stored file in .resource and never starts a stored segment with a dot", () => {
    for (const logical of VALID_PATHS) {
      const stored = toStoragePath(logical);
      expect(stored.endsWith(".resource"), stored).toBe(true);
      for (const segment of stored.split("/")) expect(segment.startsWith("."), stored).toBe(false);
    }
  });
});

describe("methodologyLocation", () => {
  it("is absolute and names the package's resources directory and manifest", () => {
    expect(path.isAbsolute(methodologyLocation.resourceRoot)).toBe(true);
    expect(path.isAbsolute(methodologyLocation.manifestPath)).toBe(true);
    expect(path.basename(methodologyLocation.resourceRoot)).toBe("resources");
    expect(path.basename(methodologyLocation.manifestPath)).toBe("manifest.json");
    expect(path.dirname(methodologyLocation.manifestPath)).toBe(path.dirname(methodologyLocation.resourceRoot));
    expect(path.basename(path.dirname(methodologyLocation.manifestPath))).toBe("methodology");
  });

  it("cannot be modified", () => {
    expect(Object.isFrozen(methodologyLocation)).toBe(true);
  });
});
