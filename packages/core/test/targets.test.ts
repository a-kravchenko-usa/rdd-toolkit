import { describe, expect, it } from "vitest";
import { isNestedPath, isStoryFile, targetSegments, targetWords, versionOfPath } from "../src/shared/targets.js";

// Story v3.1/005 (Superstory in Studio), slice 2.1 (UT-11; FR-027 to FR-029, NFR-5; AC-012, AC-018): the shapes of a command's target with nested Stories, and the one place that names a target.

const V2 = "knowledge/ongoing/v2";
const STORY = `${V2}/stories/001-a`;
const GAME = `${V2}/stories/004-game`;
const PART = `${GAME}/001-moves`;

describe("the shape of a target", () => {
  it("accepts a Story directly in `stories/` and in numbered folders within it, at any depth, for a Story and a Superstory alike", () => {
    for (const kind of ["story", "superstory"] as const) for (const path of [STORY, PART, `${PART}/002-deeper`]) expect(targetSegments(kind, path), `${kind} ${path}`).toEqual(path.split("/"));
  });

  it("refuses every other path as a Story's: too short, another place, a folder that is not numbered, Story 000, a file, and names that leave the folder", () => {
    const bad = [
      V2, `${V2}/stories`, `${V2}/fixes/001-a`, "knowledge/fundamental/v2/stories/001-a", "/etc/passwd", "", `${GAME}/`, `${GAME}/notes`, `${GAME}/notes/001-a`, `${GAME}/000-migration`, `${V2}/stories/000-migration`,
      `${GAME}/01-spec.md`, `${GAME}/..`, `${GAME}/../../../../../etc`, `${GAME}/001-a\\b`, `${GAME}/001-a\u0000b`, `${GAME}//001-a`, `${GAME}/1-a`, `${GAME}/0001-a`,
    ];
    for (const path of bad) for (const kind of ["story", "superstory"] as const) expect(targetSegments(kind, path), path).toBeUndefined();
  });

  it("keeps a version's and a `stories/` folder's shape as they were", () => {
    expect(targetSegments("version", V2)).toEqual(V2.split("/"));
    expect(targetSegments("stories", `${V2}/stories`)).toEqual(`${V2}/stories`.split("/"));
    for (const path of [GAME, PART, `${V2}/fixes`]) expect(targetSegments("stories", path), path).toBeUndefined();
    for (const path of [`${V2}/stories`, "knowledge/ongoing"]) expect(targetSegments("version", path), path).toBeUndefined();
    expect(versionOfPath(`${PART}/03-tasks.md`)).toBe(V2);
  });

  it("knows a nested path from an ordinary one", () => expect([STORY, GAME, PART].map(isNestedPath)).toEqual([false, false, true]));
});

describe("the words of a target (FR-028, AC-012)", () => {
  it("tells apart Story 001, part 001 of Superstory 004 and Superstory 004", () => {
    expect(targetWords("rdd-plan", STORY)).toBe("Story 001");
    expect(targetWords("rdd-plan", PART, "story")).toBe("Story 004/001");
    expect(targetWords("rdd-superstory", GAME, "superstory")).toBe("Superstory 004");
    expect(targetWords("rdd-sync-superstory", GAME, "superstory")).toBe("Superstory 004");
    expect(targetWords("rdd-specify", GAME, "superstory")).toBe("New Story in Superstory 004");
  });

  it("names the other targets as before, and nothing for a path of no known shape", () => {
    expect(targetWords("rdd-specify", `${V2}/stories`)).toBe("New Story");
    expect(targetWords("rdd-superstory", `${V2}/stories`)).toBe("New Superstory");
    expect(targetWords("rdd-release-version", V2)).toBe("Version v2");
    for (const path of ["somewhere/else", `${GAME}/notes`, ""]) expect(targetWords("rdd-plan", path)).toBeUndefined();
  });
});

it("a Story's own file is one with only numbered folders between it and `stories/` (FR-029)", () => {
  for (const path of [`${STORY}/001-a.md`, `${GAME}/004-game.md`, `${PART}/03-tasks.md`, `${PART}/002-deeper/x.md`]) expect(isStoryFile(path), path).toBe(true);
  for (const path of [`${V2}/v2.md`, `${V2}/stories/note.md`, `${STORY}/evidence/x.md`, `${PART}/evidence/run/x.md`, `${GAME}/notes/001-a/x.md`, `${V2}/fixes/001-a/x.md`, "knowledge/fundamental/a.md"]) expect(isStoryFile(path), path).toBe(false);
});
