import { describe, expect, it } from "vitest";
import { tabKeyAction } from "../../src/page/terminal/TerminalArea";
import { RESTART_TEXT, applyServer, cancelConfirm, channelLost, closeConfirmed, closeRequest, exitText, initialTerminals, needsRestart, select, selectRelative, unavailableText } from "../../src/page/terminal/terminals";
import type { TerminalsModel } from "../../src/page/terminal/terminals";

// Story v2/004, slice 7 (FR-001, FR-009 to FR-012, FR-023, AC-001, AC-010, AC-028): the page's model of its terminals, as a pure reducer.

const id = (n: number): string => n.toString(16).padStart(32, "0");
const item = (n: number, state: "running" | "ending" | "ended" = "running", exit?: { code: number } | { signal: string }) => ({ id: id(n), label: `Terminal ${String(n)}`, state, ...(exit === undefined ? {} : { exit }) });
const listed = (model: TerminalsModel, ...items: Array<ReturnType<typeof item>>): TerminalsModel => applyServer(model, { type: "terminals", status: "available", items });

describe("the empty state and the list (FR-001)", () => {
  it("starts with no session, nothing selected and no status; a list makes terminals ready and live and selects the first tab", () => {
    const start = initialTerminals();
    expect(start).toMatchObject({ access: "unknown", sessions: [], live: false });
    const model = listed(start, item(1), item(2));
    expect(model).toMatchObject({ access: "ready", live: true, selected: id(1) });
    expect(model.sessions.map((session) => session.label)).toEqual(["Terminal 1", "Terminal 2"]);
  });

  it("keeps the selection while its session exists and moves it when it goes", () => {
    let model = select(listed(initialTerminals(), item(1), item(2)), id(2));
    expect(model.selected).toBe(id(2));
    model = listed(model, item(1), item(2), item(3));
    expect(model.selected).toBe(id(2));
    model = listed(model, item(1), item(3));
    expect(model.selected).toBe(id(1));
    expect(select(model, id(9)).selected).toBe(id(1));
  });

  it("moves the selection by one, wrapping, for the arrow keys", () => {
    const model = listed(initialTerminals(), item(1), item(2), item(3));
    expect(selectRelative(model, 1).selected).toBe(id(2));
    expect(selectRelative(selectRelative(selectRelative(model, 1), 1), 1).selected).toBe(id(1));
    expect(selectRelative(model, -1).selected).toBe(id(3));
    expect(selectRelative(initialTerminals(), 1).selected).toBeUndefined();
  });

  it("maps keys of the tab bar to the actions of the ARIA tabs pattern", () => {
    expect([tabKeyAction("ArrowRight"), tabKeyAction("ArrowLeft"), tabKeyAction("Home"), tabKeyAction("End"), tabKeyAction("Enter"), tabKeyAction("a")]).toEqual(["next", "previous", "first", "last", undefined, undefined]);
  });
});

describe("states and the one polite status line (FR-009, BR-7, AC-010)", () => {
  it("announces a session that ended, with how, once, and not again on the next list", () => {
    let model = listed(initialTerminals(), item(1), item(2));
    model = listed(model, item(1, "ended", { code: 3 }), item(2));
    expect(model.status).toBe("Terminal 1 ended with status 3.");
    expect(model.sessions[0]?.state).toBe("ended");
    model = listed(model, item(1, "ended", { code: 3 }), item(2, "ended", { signal: "SIGKILL" }));
    expect(model.status).toBe("Terminal 2 ended by the signal SIGKILL.");
    expect(exitText({ code: 0 })).toBe("ended with status 0");
    expect(exitText(undefined)).toBe("ended");
  });

  it("says plainly that terminals are unavailable here, with the reason class, and never a stack or a path", () => {
    const model = applyServer(initialTerminals(), { type: "terminals", status: "unavailable", reason: "not-permitted", items: [] });
    expect(model.access).toBe("unavailable");
    expect(model.status).toBe(unavailableText("not-permitted"));
    expect(model.status).toBe("Terminals are unavailable here: the terminal component is not permitted to run.");
    for (const reason of ["platform", "missing", "not-permitted", "failed", "weird"]) expect(unavailableText(reason)).not.toMatch(/\/|\\|\bat \w+\b.*:\d+/);
  });

  it("says the limit, a stopping instance, a failed start and refused input, each as one plain sentence", () => {
    let model = listed(initialTerminals(), item(1));
    model = applyServer(model, { type: "create-result", outcome: "limit" });
    expect(model.status).toBe("No more terminals can be opened: the limit is reached. Close one first.");
    model = applyServer(model, { type: "create-result", outcome: "shutting-down" });
    expect(model.status).toBe("Studio is stopping: no terminal can be opened.");
    model = applyServer(model, { type: "create-result", outcome: "failed", reason: "permission-denied" });
    expect(model.status).toBe("The terminal could not be started: permission was denied.");
    model = applyServer(model, { type: "input-refused", session: id(1), reason: "too-large" });
    expect(model.status).toBe("Terminal 1: that input was too large and was refused.");
    model = applyServer(model, { type: "input-refused", session: id(1), reason: "ended" });
    expect(model.status).toBe("Terminal 1 has ended: the input was refused.");
    expect(applyServer(model, { type: "create-result", outcome: "unavailable", reason: "missing" }).access).toBe("unavailable");
  });

  it("selects a session it just created, and says that earlier output was dropped when a screen says so", () => {
    let model = listed(initialTerminals(), item(1), item(2));
    model = applyServer(model, { type: "create-result", outcome: "created", id: id(2) });
    expect(model.selected).toBe(id(2));
    model = applyServer(model, { type: "snapshot", session: id(2), data: "", cols: 80, rows: 24, truncated: true });
    expect(model.dropped).toEqual({ [id(2)]: true });
    expect(model.status).toBe("Earlier output was dropped.");
    expect(applyServer(model, { type: "snapshot", session: id(1), data: "", cols: 80, rows: 24, truncated: false })).toBe(model);
    model = listed(model, item(1));
    expect(model.dropped).toEqual({});
  });

  it("disables input while the channel is lost and marks every tab as reconnecting, until the list is back", () => {
    let model = listed(initialTerminals(), item(1));
    expect(model.live).toBe(true);
    model = channelLost(model);
    expect(model.live).toBe(false);
    expect(model.sessions).toHaveLength(1);
    expect(listed(model, item(1)).live).toBe(true);
  });

  it("tells a browser window that has no capability to restart Studio, and shows no sessions", () => {
    const model = needsRestart(listed(initialTerminals(), item(1)));
    expect(model).toMatchObject({ access: "needs-restart", sessions: [], live: false, status: RESTART_TEXT });
    expect(RESTART_TEXT).toBe("Terminals and documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here.");
  });
});

describe("closing a tab (FR-011, D-8)", () => {
  it("asks the server first; a needs-confirmation answer opens the confirmation, declining changes nothing, confirming sends the confirmed close", () => {
    expect(closeRequest(id(1))).toEqual({ type: "close", session: id(1), confirmed: false });
    expect(closeConfirmed(id(1))).toEqual({ type: "close", session: id(1), confirmed: true });
    let model = listed(initialTerminals(), item(1), item(2));
    model = applyServer(model, { type: "close-result", session: id(2), outcome: "needs-confirmation" });
    expect(model.confirm).toBe(id(2));
    expect(cancelConfirm(model).confirm).toBeUndefined();
    expect(cancelConfirm(model).sessions).toEqual(model.sessions);
    expect(applyServer(model, { type: "close-result", session: id(2), outcome: "closed" }).confirm).toBeUndefined();
    expect(applyServer(model, { type: "close-result", session: id(2), outcome: "failed" }).status).toBe("Terminal 2 could not be ended and stays open.");
  });

  it("drops a confirmation whose session is gone", () => {
    let model = applyServer(listed(initialTerminals(), item(1), item(2)), { type: "close-result", session: id(2), outcome: "needs-confirmation" });
    model = listed(model, item(1));
    expect(model.confirm).toBeUndefined();
  });
});
