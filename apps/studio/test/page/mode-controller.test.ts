import { describe, expect, it } from "vitest";
import { ModeController, modeOfPage } from "../../src/page/mode/controller.js";
import { identityRoom } from "../../src/page/mode/givesWay.js";
import { MODES, isMode, otherMode, switchLabel } from "../../src/shared/mode.js";

// Story v3.2/002, slice 2 (VC-06, VC-01; FR-003, FR-005, FR-007, FR-008): the page's own mode, and the path that gives way to the switch.

function page(live = true, taken = true) {
  const sent: Array<Record<string, unknown>> = [];
  let drawn = 0;
  const controller = new ModeController("world", () => drawn++);
  controller.connect((text) => (taken && sent.push(JSON.parse(text) as Record<string, unknown>), taken));
  controller.setLive(live);
  return { controller, sent, drawn: () => drawn, answer: (id: number, remembered: boolean) => controller.receive({ type: "mode-result", id, remembered }) };
}

describe("the page's mode", () => {
  it("is the world when the page says nothing of it", () => {
    expect(modeOfPage()).toBe("world");
    expect([isMode("world"), isMode("workbench"), isMode("World"), isMode(undefined), isMode("constructor")]).toEqual([true, true, false, false, false]);
  });

  it("names in each presentation where a press leads", () => {
    expect(MODES.map((mode) => [mode, otherMode(mode), switchLabel(mode)])).toEqual([["world", "workbench", "Workbench view"], ["workbench", "world", "World view"]]);
  });

  it("changes at once, asks to have it kept in exactly these words, and says nothing more when it is", () => {
    const { controller, sent, drawn, answer } = page();
    controller.switchTo("workbench");
    expect([controller.model, sent, drawn()]).toEqual([{ mode: "workbench", unremembered: 0 }, [{ type: "mode-set", id: 1, mode: "workbench" }], 1]);
    answer(1, true);
    controller.setLive(false);
    expect([controller.model, drawn()]).toEqual([{ mode: "workbench", unremembered: 0 }, 1]);
  });

  it("does nothing for the mode it has", () => {
    const { controller, sent, drawn } = page();
    controller.switchTo("world");
    expect([sent, drawn()]).toEqual([[], 0]);
  });

  it.each([["without a connection", false, true], ["when the message cannot be sent", true, false]])("changes %s, and says that it is not remembered", (_case, live, taken) => {
    const { controller, sent } = page(live, taken);
    controller.switchTo("workbench");
    expect([controller.model, sent]).toEqual([{ mode: "workbench", unremembered: 1 }, []]);
    controller.switchTo("world");
    expect(controller.model).toEqual({ mode: "world", unremembered: 2 });
  });

  it("says so too when the server could not keep it, and when the connection goes before the answer", () => {
    const refused = page();
    refused.controller.switchTo("workbench");
    refused.answer(1, false);
    expect(refused.controller.model).toEqual({ mode: "workbench", unremembered: 1 });
    const lost = page();
    lost.controller.switchTo("workbench");
    lost.controller.setLive(false);
    expect(lost.controller.model).toEqual({ mode: "workbench", unremembered: 1 });
  });

  it("takes only the answer to the last of quick switches, and nothing that is no answer; no message changes the mode", () => {
    const { controller, answer } = page();
    controller.switchTo("workbench");
    controller.switchTo("world");
    answer(1, false);
    for (const message of [null, "mode-result", { type: "mode-result" }, { type: "mode-set", id: 9, mode: "workbench" }, { type: "mode-state", mode: "workbench" }]) controller.receive(message);
    expect(controller.model).toEqual({ mode: "world", unremembered: 0 });
    answer(2, false);
    expect(controller.model).toEqual({ mode: "world", unremembered: 1 });
  });
});

describe("the path that gives way to the switch", () => {
  const chips = { identity: 480, path: 345, others: [218, 90], gap: 6 };
  it("keeps its whole width while the chips do not reach the switch", () => {
    expect(identityRoom(chips, 800, 900)).toBeUndefined();
  });
  it("is cut by what they reach too far", () => {
    expect(identityRoom(chips, 790.5, 900)).toBe(470);
  });
  it("is left alone where the chips take two lines anyway, and where it is too short to give so much", () => {
    expect(identityRoom(chips, 700, 799)).toBeUndefined();
    expect(identityRoom({ ...chips, path: 100 }, 750, 900)).toBeUndefined();
  });
});
