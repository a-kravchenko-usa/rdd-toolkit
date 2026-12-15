import { describe, expect, it } from "vitest";
import type { ContentHeader } from "../../src/shared/documents";
import { DocumentSession, IDLE_MS, MIN_INTERVAL_MS, RETRY_DELAYS_MS, WATCHDOG_MS } from "../../src/page/documents/session";
import type { Ports } from "../../src/page/documents/session";
import { DocumentController } from "../../src/page/documents/controller";
import { Navigation } from "../../src/page/documents/navigation";
import type { HistoryEnvironment } from "../../src/page/documents/navigation";
import { statusWords } from "../../src/page/documents/DocumentWorkspace";

// Story v2/011, slice 6 (VC-13; FR-019, AC-029, EC-6, PD-7): what happens to an open document when the page reads that its version is Released, at the model level with an injected
// clock. Text is never saved afterwards, never dropped, and never called unsaved when a `saved` answer confirmed it or unknown when it is known.

const V = (n: number): string => n.toString(16).padStart(64, "0");
const PATH = "knowledge/ongoing/v2/stories/001-x/01-spec.md";
const header = (over: Partial<ContentHeader> = {}): ContentHeader => ({ id: 1, path: PATH, kind: "knowledge-document", version: V(1), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 0, ...over });

function harness(text = "base") {
  let now = 0;
  let nextTimer = 0;
  let nextRequest = 100;
  const timers = new Map<number, { at: number; run: () => void }>();
  const sent: Array<{ kind: string; id: number }> = [];
  const request = (kind: string): number => (sent.push({ kind, id: ++nextRequest }), nextRequest);
  const ports: Ports = {
    now: () => now,
    set: (run, ms) => (timers.set(++nextTimer, { at: now + ms, run }), nextTimer),
    clear: (handle) => void timers.delete(handle as number),
    save: () => request("save"),
    recreate: () => request("recreate"),
    check: () => request("check"),
    load: () => request("load"),
  };
  const session = new DocumentSession(ports, { header: header(), text });
  const advance = (ms: number): void => {
    const end = now + ms;
    for (;;) {
      const due = [...timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (due === undefined) break;
      timers.delete(due[0]);
      now = due[1].at;
      due[1].run();
    }
    now = end;
  };
  const saves = (): number => sent.filter((entry) => entry.kind === "save").length;
  const last = (): number => sent.filter((entry) => entry.kind === "save").at(-1)!.id;
  /** Types and lets the autosave send. */
  const typeAndSend = (value: string): number => {
    session.edit(value);
    advance(IDLE_MS + MIN_INTERVAL_MS);
    return last();
  };
  return { session, advance, sent, saves, last, typeAndSend };
}

const words = (h: ReturnType<typeof harness>): string => statusWords(h.session.view().status, PATH);

/** Nothing is sent again, whatever time passes and whatever is pressed. */
function quiet(h: ReturnType<typeof harness>): void {
  const before = h.sent.length;
  const text = h.session.view().text;
  h.session.edit(`${text} more`);
  h.session.saveNow();
  h.session.keepMine();
  h.session.recreate();
  h.session.checkDisk();
  h.advance(RETRY_DELAYS_MS.reduce((a, b) => a + b, 0) + WATCHDOG_MS);
  expect(h.sent.length).toBe(before);
  expect(h.session.view().text).toBe(text);
}

describe("a document with nothing unsaved (plan 2.7 B)", () => {
  it("holds nothing and asks to be read again, read-only", () => {
    const h = harness();
    h.session.released();
    expect(h.session.view()).toMatchObject({ held: false, released: true, editable: false, reopen: "plain", status: { kind: "read-only", reason: "released-version" } });
    expect(words(h)).toBe("Read-only: v2 is recorded Released. Studio does not change released history; a terminal or another editor can.");
    expect(h.sent).toEqual([]);
  });
});

describe("unsaved text is held, and never saved afterwards", () => {
  it("is held as unsaved when no save is under way, visible, with autosave stopped for good", () => {
    const h = harness();
    h.session.edit("base typed");
    h.session.released();
    expect(h.session.view()).toMatchObject({ held: true, editable: false, text: "base typed", reopen: undefined, status: { kind: "released", held: "unsaved" } });
    expect(words(h)).toBe("Read-only: v2 is recorded Released. Your edits were not saved. They are kept here until you discard them.");
    expect(h.saves()).toBe(0);
    quiet(h);
    expect(h.session.blocksLeaving).toBe(true);
  });

  it("waits for the answer of a save under way, then says saved and holds nothing when that answer confirms all of it", () => {
    const h = harness();
    const id = h.typeAndSend("base typed");
    h.session.released();
    expect(words(h)).toBe("Saving… v2 is now recorded Released.");
    expect(h.session.blocksLeaving).toBe(true);
    h.session.saveAnswer(id, { kind: "saved", version: V(2) });
    expect(h.session.view()).toMatchObject({ held: false, reopen: "saved" });
    expect(h.saves()).toBe(1);
  });

  it("is partly unsaved when more was typed while the save was under way", () => {
    const h = harness();
    const id = h.typeAndSend("base typed");
    h.session.released();
    h.session.edit("base typed and more");
    h.session.saveAnswer(id, { kind: "saved", version: V(2) });
    expect(h.session.view().status).toEqual({ kind: "released", held: "partly" });
    expect(words(h)).toContain("Your edits up to the last save were saved; the text after it was not saved.");
    quiet(h);
  });

  it.each([
    ["the server refused it as released", { kind: "cannot-save", reason: "released-version" }],
    ["it failed", { kind: "cannot-save", reason: "permission" }],
    ["the file is gone", { kind: "unavailable", reason: "not-found" }],
  ] as const)("is held as unsaved when %s", (_, answer) => {
    const h = harness();
    const id = h.typeAndSend("base typed");
    h.session.released();
    h.session.saveAnswer(id, answer as never);
    expect(h.session.view().status).toEqual({ kind: "released", held: "unsaved" });
    quiet(h);
  });

  it("is never called unsaved when the outcome is not known: no answer, Studio stopped, or written without confirmation", () => {
    for (const lose of [(h: ReturnType<typeof harness>) => h.advance(WATCHDOG_MS + 1), (h: ReturnType<typeof harness>) => h.session.stopped(), (h: ReturnType<typeof harness>) => h.session.capabilityLost()]) {
      const h = harness();
      h.typeAndSend("base typed");
      h.session.released();
      lose(h);
      expect(h.session.view().status).toEqual({ kind: "released", held: "unknown" });
      expect(words(h)).toContain("Whether your last save was written is not known.");
      expect(words(h)).not.toContain("not saved");
      expect(h.session.view().held).toBe(true);
    }
    const h = harness();
    const id = h.typeAndSend("base typed");
    h.session.released();
    h.session.saveAnswer(id, { kind: "written-unconfirmed", version: V(2), reason: "io" });
    expect(h.session.view().status).toEqual({ kind: "released", held: "written" });
    expect(words(h)).toContain("written, but the system did not confirm");
    quiet(h);
  });

  it("is held as unknown when a save had already timed out before the release was read", () => {
    const h = harness();
    h.typeAndSend("base typed");
    // past the watchdog, before the first retry
    h.advance(WATCHDOG_MS - 500);
    h.session.released();
    expect(h.session.view().status).toEqual({ kind: "released", held: "unknown" });
  });

  it("stays unknown when a retry after a lost answer is refused: the first attempt's outcome is still not known", () => {
    const h = harness();
    h.typeAndSend("base typed");
    h.advance(WATCHDOG_MS + RETRY_DELAYS_MS[0]!);
    h.session.released();
    h.session.saveAnswer(h.last(), { kind: "cannot-save", reason: "released-version" });
    expect(h.session.view().status).toEqual({ kind: "released", held: "unknown" });
    expect(words(h)).not.toContain("not saved");
  });

  it("does not read a document again that was read already under the release", async () => {
    const w = workspace();
    w.controller.lifecycle(PATH, "released");
    await w.controller.open({ path: PATH }, { push: false });
    w.answer("base", archived);
    w.controller.lifecycle(PATH, "released");
    expect(w.opens()).toHaveLength(1);
    // the server not yet saying so: read-only at once, and still read only once
    const early = workspace();
    early.controller.lifecycle(PATH, "released");
    await early.controller.open({ path: PATH }, { push: false });
    early.answer("base");
    expect(early.opens()).toHaveLength(1);
    expect(early.controller.model.session).toMatchObject({ editable: false, released: true, held: false });
  });

  it("is held when the server refuses a save before the page read the release", () => {
    const h = harness();
    const id = h.typeAndSend("base typed");
    h.session.saveAnswer(id, { kind: "cannot-save", reason: "released-version" });
    expect(h.session.view()).toMatchObject({ held: true, released: true, status: { kind: "released", held: "unsaved" } });
    quiet(h);
  });

  it("stays held whatever the disk or the connection does later, and leaving is not allowed by itself", async () => {
    const h = harness();
    h.session.edit("base typed");
    h.session.released();
    h.session.checkDisk();
    h.session.stopped();
    expect(h.session.view()).toMatchObject({ held: true, text: "base typed", status: { kind: "released", held: "unsaved" } });
    expect(await h.session.flush()).toBe(false);
  });
});

// ---- the controller: the question before held text is dropped, and the read-only reading that replaces a clean view ----------------------------------------------------------------------

function workspace() {
  const texts: Array<Record<string, unknown>> = [];
  const env: HistoryEnvironment = { state: () => undefined, hash: () => "", push: () => undefined, replace: () => undefined, onPop: () => () => undefined } as never;
  const controller = new DocumentController({ send: (text) => (texts.push(JSON.parse(text) as Record<string, unknown>), true), sendBinary: () => true, scheduler: { set: () => 1, clear: () => undefined }, now: () => 0, changed: () => undefined, navigation: new Navigation(env, "inst") });
  const opens = () => texts.filter((message) => message["type"] === "doc-open");
  const answer = (text: string, over: Partial<ContentHeader> = {}): void => {
    const json = new TextEncoder().encode(JSON.stringify(header({ id: opens().at(-1)!["id"] as number, ...over })));
    const body = new TextEncoder().encode(text);
    const frame = new Uint8Array(5 + json.length + body.length);
    frame[0] = 2;
    new DataView(frame.buffer).setUint32(1, json.length);
    frame.set(json, 5);
    frame.set(body, 5 + json.length);
    controller.receiveFrame(frame);
  };
  return { controller, opens, answer };
}
const archived = { editable: false, readOnly: "released-version" } as const;

describe("the controller at a release (plan 2.7 B, EC-4, EC-6)", () => {
  it("reads a clean document again, read-only, and editable again if the version returns to In Development", async () => {
    const w = workspace();
    await w.controller.open({ path: PATH }, { push: false });
    w.answer("base");
    w.controller.lifecycle(PATH, "released");
    expect(w.opens()).toHaveLength(2);
    w.answer("base", archived);
    expect(w.controller.model.session).toMatchObject({ editable: false, readOnly: "released-version", held: false });
    w.controller.lifecycle(PATH, "released");
    w.controller.lifecycle(PATH, undefined);
    expect(w.opens()).toHaveLength(2);
    w.controller.lifecycle(PATH, "in-development");
    w.answer("base");
    expect(w.controller.model.session).toMatchObject({ editable: true, held: false });
  });

  it("asks before closing or opening another document while text is held, and drops it only on the user's yes", async () => {
    const w = workspace();
    await w.controller.open({ path: PATH }, { push: false });
    w.answer("base");
    w.controller.edit("base typed");
    w.controller.lifecycle(PATH, "released");
    expect(await w.controller.requestClose()).toBe(false);
    expect(w.controller.model).toMatchObject({ phase: "open", asking: "leave", session: { text: "base typed", held: true } });
    w.controller.keepText();
    expect(w.controller.model.asking).toBeUndefined();
    await w.controller.open({ path: "knowledge/a.md" }, { push: false });
    expect(w.controller.model.asking).toBe("leave");
    expect(w.opens()).toHaveLength(1);
    w.controller.close();
    expect(w.controller.model.phase).toBe("open");
    w.controller.confirmAsking();
    expect(w.controller.model.phase).toBe("none");
  });

  it("keeps held text when the version returns to In Development, until the user discards it", async () => {
    const w = workspace();
    await w.controller.open({ path: PATH }, { push: false });
    w.answer("base");
    w.controller.edit("base typed");
    w.controller.lifecycle(PATH, "released");
    w.controller.lifecycle(PATH, "in-development");
    expect(w.controller.model.session).toMatchObject({ held: true, text: "base typed" });
    w.controller.discardText();
    expect(w.controller.model.asking).toBe("discard");
    w.controller.confirmAsking();
    w.answer("base");
    expect(w.controller.model.session).toMatchObject({ held: false, editable: true, text: "base" });
  });
});
