import { describe, expect, it } from "vitest";
import { blocker, destinationOf } from "../../../src/page/commands/composer.js";
import { COMMANDS, bench, dispatches, renameVersion } from "./support.js";

// Story v3/010, slice 3 (FR-023 to FR-025; AC-030 to AC-032; plan 6.1): the page's controller drives the Rename Version draft exactly as it drives every letter: one preview, Send only when the
// preview of the current text is there, one dispatch message with the version as its target, a new session with no model or effort, and `<source> to <name>` as the text. Cancel sends nothing.

const draftOf = (b: ReturnType<typeof bench>) => {
  const draft = b.controller.model.draft;
  if (draft === undefined) throw new Error("no draft");
  return draft;
};

describe("the Rename Version draft through the controller", () => {
  it("opens with the source written, previews the text, and sends one dispatch with the version as its target and a new session", () => {
    const b = bench();
    expect(b.controller.open(renameVersion)).toBe("opened");
    expect(b.sent).toEqual([{ type: "preview", request: expect.any(String), revision: 0, agent: "claude-code", command: "rdd-rename-version", text: "v3 to " }]);
    b.controller.edit("v3 to v2.1");
    b.tick();
    b.compose();
    expect(blocker(draftOf(b), b.controller.model.commands, true)).toBeUndefined();
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([
      { type: "dispatch", request: expect.any(String), agent: "claude-code", command: "rdd-rename-version", target: { kind: "version", path: "knowledge/ongoing/v3" }, destination: { kind: "new", model: null, effort: null }, text: "v3 to v2.1", cols: 100, rows: 30 },
    ]);
    expect(destinationOf(draftOf(b), COMMANDS)).toEqual({ kind: "new", model: null, effort: null });
  });

  it("sends nothing while the name is empty, whatever is pressed, and says why", () => {
    const b = bench();
    b.controller.open(renameVersion);
    b.compose();
    expect(blocker(draftOf(b), b.controller.model.commands, true)).toBe("Type the new version name first");
    b.controller.dispatch();
    b.controller.edit("v3 to    ");
    b.tick();
    b.compose();
    b.controller.dispatch();
    expect(dispatches(b)).toEqual([]);
  });

  it("is given up by Cancel without any message of dispatch, and opens again as a new letter", () => {
    const b = bench();
    b.controller.open(renameVersion);
    b.controller.edit("v3 to v2.1");
    expect(b.controller.cancel()).toBe(true);
    expect(b.controller.model.draft).toBeUndefined();
    expect(dispatches(b)).toEqual([]);
    expect(b.controller.open(renameVersion)).toBe("opened");
    expect(draftOf(b).text).toBe("v3 to ");
  });

  it("does not open a second composer over one that is out, and keeps what was typed when the same pencil is pressed again", () => {
    const b = bench();
    b.controller.open(renameVersion);
    b.controller.edit("v3 to v2.1");
    expect(b.controller.open(renameVersion)).toBe("same");
    expect(draftOf(b).text).toBe("v3 to v2.1");
    expect(b.controller.open({ command: "rdd-rename-version", target: { kind: "version", path: "knowledge/ongoing/v4" } })).toBe("busy");
  });
});
