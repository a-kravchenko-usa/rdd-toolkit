import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MARKER, SuperstoryBoard, SuperstoryPanel, openingText, superstoryBoardLabel, superstoryGuidance, superstoryRunName, targetLine, refusalWords, openDraft, textWords } from "../../src/commands/index.js";
import { pastelIsometric } from "../../src/foundation/index.js";
import type { Facts, PartDifference, PartFacts, Recorded, VersionStatus } from "../../src/world/index.js";

// Story v3.1/005 (Superstory in Studio), slice 3.3 (UT-8, UT-11; FR-021, FR-022, FR-026; AC-007, AC-009): the board of a Superstory's two commands and their letters.

const GAME = "knowledge/ongoing/v1/stories/004-snake-game";
const PARTS: PartFacts[] = [{ part: { number: "001", name: "a" }, status: "Completed" }, { part: { number: "002", name: "b" }, status: "Not Started" }];
const facts = (status: Recorded<VersionStatus> = "In Development", parts: PartFacts[] | { no: "invalid" } = PARTS): Facts => ({
  kind: "read", development: false, versions: { "knowledge/ongoing/v1": { status, released: null, issues: { open: 0 }, blockers: { open: 0 } } },
  stories: { [`${GAME}/001-a`]: { stages: Array(6).fill("Completed") as "Completed"[], slices: [true] } }, superstories: { [GAME]: { closed: null, parts } },
});
const LATE: PartDifference[] = [{ number: "002", path: `${GAME}/002-b`, row: "Not Started", own: "In Progress" }];
const nowhere = (): undefined => undefined;
const guidance = (state: Facts = facts(), outOfDate: readonly PartDifference[] = [], unavailable: (command: string) => string | undefined = nowhere) => superstoryGuidance(state, GAME, outOfDate, unavailable);
const markup = (given: ReturnType<typeof guidance>): string => renderToStaticMarkup(<SuperstoryPanel superstory={GAME} guidance={given} onRun={() => undefined} />);

describe("the board of a Superstory (FR-021, AC-009)", () => {
  it("offers exactly its two commands and no stage command, with the count and the closure at its head", () => {
    const html = markup(guidance());
    expect(guidance().rows.map((row) => [row.command, row.access.kind])).toEqual([["rdd-superstory", "offered"], ["rdd-sync-superstory", "offered"]]);
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html).toContain("<h2>004 · snake-game</h2>");
    expect(html).toContain("1 of 2 parts finished, not closed");
    expect(html).toContain("Nothing needs to be corrected.");
    for (const stage of ["Specify", "Plan", "Sandbox", "Tasks", "Implement", "Reconcile", "rdd-plan"]) expect(html).not.toContain(stage);
    expect(superstoryBoardLabel(GAME, guidance())).toBe("Superstory actions for 004-snake-game");
  });

  it("suggests the refresh only while the hint is shown, with the part and both statuses", () => {
    const late = guidance(facts(), LATE);
    expect(late.rows.map((row) => row.suggested)).toEqual([undefined, "002 reads Not Started, its own hub In Progress."]);
    expect(late.note).toBe("The parts table is out of date.");
    expect(superstoryBoardLabel(GAME, late)).toBe("Superstory actions for 004-snake-game; /rdd-sync-superstory suggested");
    expect(superstoryRunName(late.rows[1]!)).toBe("Run Refresh the parts table: starts /rdd-sync-superstory; suggested: 002 reads Not Started, its own hub In Progress.");
    expect(markup(late).match(/data-suggested="true"/g)).toHaveLength(2); // the row and the note
  });

  it("withholds both in a version recorded Released, with the reason and no suggestion; a status that cannot be read withholds nothing", () => {
    const released = guidance(facts("Released"), LATE);
    expect(released.rows.map((row) => [row.access, row.suggested])).toEqual([[{ kind: "withheld", why: "v1 is recorded Released" }, undefined], [{ kind: "withheld", why: "v1 is recorded Released" }, undefined]]);
    expect(markup(released).match(/disabled=""/g)).toHaveLength(2);
    const unknown = guidance(facts({ no: "invalid" }));
    expect(unknown.rows.map((row) => [row.access.kind, row.suggested])).toEqual([["offered", undefined], ["offered", undefined]]);
    expect(unknown.note).toBe("");
  });

  it("says why a command cannot run here, and claims nothing it could not read", () => {
    const missing = guidance(facts(), LATE, (command) => (command === "rdd-sync-superstory" ? "/rdd-sync-superstory is not installed in this project" : undefined));
    expect(missing.rows[1]).toMatchObject({ access: { kind: "withheld", why: "/rdd-sync-superstory is not installed in this project" } });
    expect(missing.rows[1]).not.toHaveProperty("suggested");
    expect(guidance(facts("In Development", { no: "invalid" }))).toMatchObject({ summary: "parts: no information, not closed", note: "The parts table cannot be read in full." });
    // a difference that has only just begun is neither said nor denied
    const begun = facts("In Development", [{ part: { number: "001", name: "a" }, status: "In Progress" }]);
    expect(guidance(begun).note).toBe("");
  });

  it("stands on the board's own frame, which draws nothing until it is asked for", () => {
    const html = renderToStaticMarkup(<SuperstoryBoard from={{ x: 10, y: 10, width: 30, height: 82, angle: 0 }} view={{ width: 1280, height: 800 }} theme="light" doc={pastelIsometric.chrome.light.document} superstory={GAME} guidance={guidance()} activation={0} composerOut={() => false} focusComposer={nowhere} returnFocus={nowhere} onRun={nowhere} />);
    expect(html).toContain(`data-rdd-presentation="${MARKER}"`);
    expect(html).not.toContain("sab-panel");
  });
});

describe("their letters (FR-022, FR-028)", () => {
  const target = { kind: "superstory", path: GAME } as const;
  it.each(["rdd-superstory", "rdd-sync-superstory"] as const)("/%s starts with the Superstory's path, and further text is optional", (command) => {
    expect(openingText({ command, target })).toBe(`${GAME}\n`);
    expect(textWords({ ...openDraft({ command, target }), text: "" })).toBeUndefined();
    expect(targetLine(command, target)).toBe(`Superstory 004 · ${GAME}`);
  });

  it("say what the folder no longer is, or that it is gone, when nothing was started", () => {
    const draft = openDraft({ command: "rdd-superstory", target });
    expect(refusalWords("target-changed", draft, undefined)).toBe("Nothing was started: 004-snake-game is no longer a Superstory.");
    expect(refusalWords("target-gone", draft, undefined)).toBe("Nothing was started: the Superstory is no longer there.");
    expect(refusalWords("version-not-in-development", draft, undefined)).toBe("Nothing was started: v1 is not recorded In Development.");
  });
});
