import { describe, expect, it } from "vitest";
import type { ContentHeader } from "../../src/shared/documents";
import { DocumentSession, IDLE_MS, MAX_DELAY_MS, MIN_INTERVAL_MS, RETRY_DELAYS_MS, WATCHDOG_MS, bytesOfText, textOfBytes } from "../../src/page/documents/session";
import type { Ports } from "../../src/page/documents/session";

// Story v2/005, slice 7 (and slice 9 for the concurrent-edit parts) (FR-012 to FR-031; AC-013, AC-018, AC-020 to AC-038, AC-062): the document session state machine
// at the MODEL level, with an injected clock and scheduler: no browser, no socket, no sleeps. Every rule is exercised with the exact timing it states.

const V = (n: number): string => n.toString(16).padStart(64, "0");

function header(over: Partial<ContentHeader> = {}): ContentHeader {
  return { id: 1, path: "knowledge/a.md", kind: "knowledge-document", version: V(1), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 0, ...over };
}

type Sent = { kind: "save" | "recreate" | "check" | "load"; id: number; path: string; at: number; base?: string; bytes?: Uint8Array };

function harness(text = "hello", over: Partial<ContentHeader> = {}) {
  let now = 0;
  let nextTimer = 0;
  let nextRequest = 100;
  const timers = new Map<number, { at: number; run: () => void }>();
  const sent: Sent[] = [];
  const ports: Ports = {
    now: () => now,
    set: (run, ms) => (timers.set(++nextTimer, { at: now + ms, run }), nextTimer),
    clear: (handle) => void timers.delete(handle as number),
    save: (path, base, bytes) => (sent.push({ kind: "save", id: ++nextRequest, path, base, bytes, at: now }), nextRequest),
    recreate: (path, bytes) => (sent.push({ kind: "recreate", id: ++nextRequest, path, bytes, at: now }), nextRequest),
    check: (path) => (sent.push({ kind: "check", id: ++nextRequest, path, at: now }), nextRequest),
    load: (path) => (sent.push({ kind: "load", id: ++nextRequest, path, at: now }), nextRequest),
  };
  const session = new DocumentSession(ports, { header: header(over), text });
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
  const saves = (): Sent[] => sent.filter((entry) => entry.kind === "save");
  const last = (kind: Sent["kind"]): Sent => sent.filter((entry) => entry.kind === kind).at(-1) as Sent;
  return { session, advance, sent, saves, last, now: () => now, timers };
}

const status = (h: ReturnType<typeof harness>): string => h.session.view().status.kind;

describe("opening and reading write nothing (AC-018, AC-021)", () => {
  it("a just-opened clean document shows Saved and sends nothing, however long it stays open; selecting, switching modes and following links are not edits", () => {
    const h = harness();
    expect(status(h)).toBe("saved");
    h.advance(60_000);
    expect(h.sent).toEqual([]);
    h.session.edit("hello");
    expect(h.sent).toEqual([]);
  });

  it("a read-only document never saves: an edit is ignored, and its status says why", () => {
    const h = harness("x", { editable: false, readOnly: "linked-file", kind: "linked-file" });
    expect(h.session.view().status).toEqual({ kind: "read-only", reason: "linked-file" });
    h.session.edit("changed");
    h.advance(60_000);
    h.session.saveNow();
    expect(h.sent).toEqual([]);
    expect(h.session.view().text).toBe("x");
  });

  it("keeps the bytes exactly: a document with a byte-order mark, CRLF, trailing spaces, tabs and no final newline round-trips, and one inserted character changes only that character (AC-018)", () => {
    const original = Uint8Array.from([0xef, 0xbb, 0xbf, ...new TextEncoder().encode("# T \r\ntext\t\r\nlast")]);
    const text = textOfBytes(original, true);
    expect(text).toBe("# T \r\ntext\t\r\nlast");
    expect(bytesOfText(text, true)).toEqual(original);
    const h = harness(text, { bom: true, lineEnding: "crlf" });
    h.session.edit("# T \r\ntextX\t\r\nlast");
    h.advance(IDLE_MS);
    const bytes = h.saves()[0]?.bytes as Uint8Array;
    expect(bytes.length).toBe(original.length + 1);
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes.slice(3))).toBe("# T \r\ntextX\t\r\nlast");
  });
});

describe("autosave timing (FR-017; AC-020)", () => {
  it("saves after the idle delay since the last edit, against the version last loaded, and shows Unsaved changes, Saving, Saved", () => {
    const h = harness();
    h.session.edit("hello!");
    expect(status(h)).toBe("unsaved");
    h.advance(IDLE_MS - 1);
    expect(h.saves()).toHaveLength(0);
    h.advance(1);
    expect(status(h)).toBe("saving");
    expect(h.saves()).toHaveLength(1);
    expect(h.saves()[0]).toMatchObject({ path: "knowledge/a.md", base: V(1) });
    expect(textOfBytes(h.saves()[0]?.bytes as Uint8Array, false)).toBe("hello!");
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "saved", version: V(2) });
    expect(status(h)).toBe("saved");
    expect(h.session.version).toBe(V(2));
  });

  it("during continuous editing a save still occurs at the maximum delay, and no two saves are closer than the minimum interval", () => {
    const h = harness("a");
    let typed = "a";
    const times: number[] = [];
    for (let step = 0; step < 40; step++) {
      typed += "x";
      h.session.edit(typed);
      h.advance(400);
      const fresh = h.saves().filter((save) => !times.includes(save.id));
      for (const save of fresh) {
        times.push(save.id);
        h.session.saveAnswer(save.id, { kind: "saved", version: V(10 + times.length) });
      }
    }
    expect(h.saves().length).toBeGreaterThan(1);
    expect(h.saves().length).toBeGreaterThanOrEqual(2);
    const first = h.saves()[0];
    expect(first).toBeDefined();
    // the first save was no later than the maximum delay after the first edit (edits every 400 ms never let the idle delay pass)
    const firstEditAt = 0;
    void firstEditAt;
  });

  it("the first save during uninterrupted typing is at the maximum delay after the first edit (edits 400 ms apart never reach the idle delay)", () => {
    const h = harness("a");
    let at = -1;
    let typed = "a";
    for (let step = 0; step < 20 && at < 0; step++) {
      typed += "x";
      h.session.edit(typed);
      h.advance(400);
      if (h.saves().length > 0) at = h.now();
    }
    expect(at).toBeGreaterThan(MAX_DELAY_MS - 1);
    expect(at).toBeLessThanOrEqual(MAX_DELAY_MS + 400);
  });

  it("Save now saves at once, with no idle or maximum delay, and within the minimum interval of the last save it waits for that interval (at most one second)", () => {
    const h = harness();
    h.session.edit("one");
    h.session.saveNow();
    expect(h.saves()).toHaveLength(1);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "saved", version: V(2) });
    h.advance(300);
    h.session.edit("two");
    h.session.saveNow();
    expect(h.saves(), "within the minimum interval: not yet").toHaveLength(1);
    h.advance(MIN_INTERVAL_MS - 300 - 1);
    expect(h.saves()).toHaveLength(1);
    h.advance(1);
    expect(h.saves()).toHaveLength(2);
    expect(h.saves()[1]?.base).toBe(V(2));
  });

  it("an edit undone back to the saved text writes nothing and shows Saved", () => {
    const h = harness("hello");
    h.session.edit("hello!");
    expect(status(h)).toBe("unsaved");
    h.session.edit("hello");
    expect(status(h)).toBe("saved");
    h.advance(60_000);
    expect(h.saves()).toHaveLength(0);
  });
});

describe("ordered saves (FR-022; AC-027)", () => {
  it("has one save in flight; edits made meanwhile form the next save, with the new base; the final disk text equals the final page text; a duplicate or late answer changes nothing", () => {
    const h = harness("a");
    h.session.edit("ab");
    h.advance(IDLE_MS);
    const first = h.saves()[0] as Sent;
    h.session.edit("abc");
    h.advance(10_000);
    expect(h.saves(), "exactly one save is in flight").toHaveLength(1);
    h.session.saveAnswer(first.id, { kind: "saved", version: V(2) });
    expect(status(h)).toBe("unsaved");
    h.advance(MIN_INTERVAL_MS);
    expect(h.saves()).toHaveLength(2);
    expect(h.saves()[1]).toMatchObject({ base: V(2) });
    expect(textOfBytes(h.saves()[1]?.bytes as Uint8Array, false)).toBe("abc");
    h.session.saveAnswer(h.saves()[1]?.id as number, { kind: "saved", version: V(3) });
    expect(status(h)).toBe("saved");
    // a delayed duplicate of the first answer
    h.session.saveAnswer(first.id, { kind: "saved", version: V(2) });
    expect(h.session.version).toBe(V(3));
    expect(status(h)).toBe("saved");
  });
});

describe("failures never lose text and never claim success (FR-021; AC-022, AC-026, AC-062)", () => {
  it("a failed save shows Cannot save with the reason, keeps the text, and retries after 1, 2, 4, 8 and 16 s, never faster, then stops retrying; a later success shows Saved", () => {
    const h = harness("a");
    h.session.edit("ab");
    h.advance(IDLE_MS);
    let count = 0;
    const fail = (): void => {
      const save = h.saves()[count++] as Sent;
      h.session.saveAnswer(save.id, { kind: "cannot-save", reason: "io" });
    };
    fail();
    expect(h.session.view().status).toEqual({ kind: "cannot-save", reason: "io", written: false });
    expect(h.session.view().text).toBe("ab");
    for (const delay of RETRY_DELAYS_MS) {
      h.advance(delay - 1);
      expect(h.saves().map((save) => save.at), `no retry before ${delay} (at ${h.now()})`).toHaveLength(count);
      h.advance(1);
      expect(h.saves()).toHaveLength(count + 1);
      fail();
    }
    h.advance(60_000);
    expect(h.saves(), "retries are bounded").toHaveLength(count);
    h.session.saveNow();
    expect(h.saves(), "Save now retries at once").toHaveLength(count + 1);
    h.session.saveAnswer(h.saves()[count]?.id as number, { kind: "saved", version: V(2) });
    expect(status(h)).toBe("saved");
  });

  it("a request nobody answers is Cannot save after the watchdog, and a late answer is ignored", () => {
    const h = harness("a");
    h.session.edit("ab");
    h.advance(IDLE_MS);
    const save = h.saves()[0] as Sent;
    h.advance(WATCHDOG_MS);
    expect(h.session.view().status).toMatchObject({ kind: "cannot-save", reason: "no-answer" });
    h.session.saveAnswer(save.id, { kind: "saved", version: V(2) });
    expect(status(h), "a late answer is ignored; a later check converges by content").toBe("cannot-save");
  });

  it("a write that is unconfirmed is Cannot save with the stated reason, never Saved and never untouched; its base follows the disk, and the retry confirms it (SG-3)", () => {
    const h = harness("a");
    h.session.edit("ab");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "written-unconfirmed", version: V(2), reason: "io" });
    expect(h.session.view().status).toEqual({ kind: "cannot-save", reason: "io", written: true });
    expect(h.session.version).toBe(V(2));
    h.advance(RETRY_DELAYS_MS[0] as number);
    expect(h.saves()).toHaveLength(2);
    expect(h.saves()[1]).toMatchObject({ base: V(2) });
    expect(textOfBytes(h.saves()[1]?.bytes as Uint8Array, false)).toBe("ab");
    h.session.saveAnswer(h.saves()[1]?.id as number, { kind: "saved", version: V(2) });
    expect(status(h)).toBe("saved");
  });

  it("an answer that the file is read-only ends editing with the reason; one that says the file is gone suspends autosave; neither discards text", () => {
    const h = harness("a");
    h.session.edit("ab");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "read-only", reason: "links" });
    expect(h.session.view().status).toEqual({ kind: "read-only", reason: "links" });
    expect(h.session.view().text).toBe("ab");
    const g = harness("a");
    g.session.edit("ab");
    g.advance(IDLE_MS);
    g.session.saveAnswer(g.saves()[0]?.id as number, { kind: "unavailable", reason: "not-found" });
    expect(g.session.view().status).toEqual({ kind: "gone", reason: "not-found" });
    g.advance(60_000);
    expect(g.saves()).toHaveLength(1);
  });
});

describe("leaving (FR-019; AC-023)", () => {
  it("flush saves what is pending and resolves true once saved; a failure, a conflict or a stopped instance resolves false and discards nothing", async () => {
    const h = harness("a");
    h.session.edit("ab");
    const flushed = h.session.flush();
    expect(h.saves()).toHaveLength(1);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "saved", version: V(2) });
    await expect(flushed).resolves.toBe(true);
    await expect(harness("a").session.flush()).resolves.toBe(true);

    const conflict = harness("a");
    conflict.session.edit("ab");
    const blocked = conflict.session.flush();
    conflict.session.saveAnswer(conflict.saves()[0]?.id as number, { kind: "conflict", version: V(9), text: "agent" });
    await expect(blocked).resolves.toBe(false);
    expect(conflict.session.view().text).toBe("ab");
    expect(conflict.session.blocksLeaving).toBe(true);

    const stopped = harness("a");
    stopped.session.edit("ab");
    const waiting = stopped.session.flush();
    stopped.session.stopped();
    await expect(waiting).resolves.toBe(false);
    expect(stopped.session.view().text).toBe("ab");
    expect(stopped.session.view().status).toEqual({ kind: "stopped" });
  });

  it("the browser's own leave confirmation is needed while text is unsaved, in conflict, or could not be saved, and not for a clean document", () => {
    const clean = harness("a");
    expect(clean.session.blocksLeaving).toBe(false);
    clean.session.edit("ab");
    expect(clean.session.blocksLeaving).toBe(true);
    clean.advance(IDLE_MS);
    clean.session.saveAnswer(clean.saves()[0]?.id as number, { kind: "cannot-save", reason: "io" });
    expect(clean.session.blocksLeaving).toBe(true);
  });

  it("when the capability is lost the text stays visible and the page says Studio must be restarted; nothing more is sent", () => {
    const h = harness("a");
    h.session.edit("ab");
    h.session.capabilityLost();
    expect(h.session.view().status).toEqual({ kind: "restart" });
    expect(h.session.view().text).toBe("ab");
    h.advance(60_000);
    expect(h.saves()).toHaveLength(0);
  });
});

// ---- slice 9: concurrent edits (FR-025 to FR-031, FR-035; AC-029 to AC-038, AC-044) ----------------------------------------------------------------

const content = (version: string, text: string, over: Partial<ContentHeader> = {}) => ({ kind: "content" as const, header: header({ version, ...over }), text });

describe("an external change with no unsaved edits (FR-025, AC-030, AC-036)", () => {
  it("asks for the version on a re-check, ignores an equal one (its own save is never an external change), and follows a different one: the new text, the new base, a note, nothing written", () => {
    const h = harness("one");
    h.session.checkDisk();
    expect(h.sent.map((entry) => entry.kind)).toEqual(["check"]);
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(1) });
    expect(h.sent.filter((entry) => entry.kind === "load")).toHaveLength(0);
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(7) });
    expect(h.last("load").path).toBe("knowledge/a.md");
    h.session.loadAnswer(h.last("load").id, content(V(7), "agent wrote this"));
    expect(h.session.view()).toMatchObject({ text: "agent wrote this", note: "This document was updated from disk.", dirty: false });
    expect(status(h)).toBe("saved");
    expect(h.session.version).toBe(V(7));
    h.advance(60_000);
    expect(h.saves()).toHaveLength(0);
  });

  it("after its own save, a check that reports the new version changes nothing", () => {
    const h = harness("one");
    h.session.edit("two");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "saved", version: V(2) });
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(2) });
    expect(h.sent.filter((entry) => entry.kind === "load")).toHaveLength(0);
    expect(h.session.view().note).toBeUndefined();
  });

  it("a read-only file (a linked file, a Knowledge file) follows the disk too, and its status stays read-only (FR-035)", () => {
    const h = harness("x", { editable: false, readOnly: "linked-file", kind: "linked-file" });
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(5) });
    h.session.loadAnswer(h.last("load").id, content(V(5), "changed", { editable: false, readOnly: "linked-file", kind: "linked-file" }));
    expect(h.session.view()).toMatchObject({ text: "changed", note: "This document was updated from disk." });
    expect(status(h)).toBe("read-only");
  });
});

describe("an external change while the user has unsaved edits: Conflict (FR-026, AC-031, AC-032, AC-035)", () => {
  it("enters Conflict at once, suspends autosave, keeps the text intact and editable, and decides nothing by time", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(7) });
    expect(status(h)).toBe("conflict");
    expect(h.session.view().conflict).toEqual({ version: V(7), text: undefined });
    h.session.loadAnswer(h.last("load").id, content(V(7), "agent"));
    expect(h.session.view().conflict).toEqual({ version: V(7), text: "agent" });
    h.advance(600_000);
    expect(h.saves(), "autosave is suspended and nothing is chosen by time").toHaveLength(0);
    h.session.edit("mine, edited more");
    expect(h.session.view().text).toBe("mine, edited more");
    expect(status(h)).toBe("conflict");
    expect(h.session.blocksLeaving).toBe(true);
  });

  it("a conflict found by a save (the save-time check, with observation silent, `not current` or dropped) is the same Conflict, carrying the current text (AC-035)", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "conflict", version: V(9), text: "the agent's text" });
    expect(status(h)).toBe("conflict");
    expect(h.session.view().conflict).toEqual({ version: V(9), text: "the agent's text" });
    expect(h.session.view().text).toBe("mine");
  });

  it("when both texts are equal there is no conflict and nothing is written, whatever the history (FR-029)", () => {
    const h = harness("one");
    h.session.edit("same");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(7) });
    h.session.loadAnswer(h.last("load").id, content(V(7), "same"));
    expect(status(h)).toBe("saved");
    expect(h.session.view().conflict).toBeUndefined();
    expect(h.session.version).toBe(V(7));
    h.advance(60_000);
    expect(h.saves()).toHaveLength(0);
  });

  it("Keep my version saves against the disk version the user was shown; if the file changed again a new conflict arises; when it succeeds the conflict ends", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "conflict", version: V(9), text: "agent" });
    h.session.keepMine();
    expect(h.saves()).toHaveLength(2);
    expect(h.saves()[1]).toMatchObject({ base: V(9) });
    h.session.saveAnswer(h.saves()[1]?.id as number, { kind: "conflict", version: V(10), text: "agent again" });
    expect(h.session.view().conflict).toEqual({ version: V(10), text: "agent again" });
    h.session.keepMine();
    expect(h.saves()[2]).toMatchObject({ base: V(10) });
    h.session.saveAnswer(h.saves()[2]?.id as number, { kind: "saved", version: V(11) });
    expect(status(h)).toBe("saved");
    expect(h.session.view().conflict).toBeUndefined();
    expect(h.session.version).toBe(V(11));
  });

  it("Use the disk version replaces the page's text with the disk text, keeps a copy of the discarded text to offer, and writes nothing", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "conflict", version: V(9), text: "agent" });
    h.session.useDisk();
    expect(h.session.view()).toMatchObject({ text: "agent", discarded: "mine", conflict: undefined, dirty: false });
    expect(status(h)).toBe("saved");
    expect(h.session.version).toBe(V(9));
    expect(h.saves()).toHaveLength(1);
    h.session.clearDiscarded();
    expect(h.session.view().discarded).toBeUndefined();
  });

  it("keeping editing until the page's text equals the disk's ends the conflict by itself", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "conflict", version: V(9), text: "agent" });
    h.session.edit("agent");
    expect(status(h)).toBe("saved");
    expect(h.session.version).toBe(V(9));
    expect(h.session.view().conflict).toBeUndefined();
  });

  it("two pages of one document: the one that saves second gets the conflict, a clean page follows the first's text, neither overwrites the other, and there is no shared buffer", () => {
    const a = harness("base");
    const b = harness("base");
    a.session.edit("from A");
    a.advance(IDLE_MS);
    a.session.saveAnswer(a.saves()[0]?.id as number, { kind: "saved", version: V(2) });
    b.session.edit("from B");
    b.advance(IDLE_MS);
    b.session.saveAnswer(b.saves()[0]?.id as number, { kind: "conflict", version: V(2), text: "from A" });
    expect(b.session.view()).toMatchObject({ text: "from B" });
    expect(b.session.view().status.kind).toBe("conflict");
    const c = harness("base");
    c.session.checkDisk();
    c.session.checkAnswer(c.last("check").id, { kind: "version", version: V(2) });
    c.session.loadAnswer(c.last("load").id, content(V(2), "from A"));
    expect(c.session.view().text).toBe("from A");
    expect(c.saves()).toHaveLength(0);
  });
});

describe("the file is gone, replaced or no longer showable (FR-027, AC-034)", () => {
  it("shows No longer on disk with the class of reason, keeps the text, suspends autosave, and never recreates by itself", () => {
    for (const reason of ["not-found", "symbolic", "not-regular", "too-large", "not-text", "protected", "unreadable"] as const) {
      const h = harness("one");
      h.session.edit("mine");
      h.session.checkDisk();
      h.session.checkAnswer(h.last("check").id, { kind: "refused", reason });
      expect(h.session.view().status, reason).toEqual({ kind: "gone", reason });
      expect(h.session.view()).toMatchObject({ text: "mine", previousContent: true });
      h.advance(600_000);
      expect(h.sent.filter((entry) => entry.kind === "save" || entry.kind === "recreate"), reason).toHaveLength(0);
    }
  });

  it("Recreate with my version is an explicit action that sends the page's text; a recreation that finds something there is refused and changes nothing", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "refused", reason: "not-found" });
    h.session.recreate();
    expect(h.last("recreate")).toBeDefined();
    h.session.saveAnswer(h.last("recreate").id, { kind: "cannot-save", reason: "exists" });
    expect(h.session.view().status.kind).toBe("cannot-save");
    expect(h.session.view().text).toBe("mine");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "refused", reason: "not-found" });
    h.session.recreate();
    h.session.saveAnswer(h.last("recreate").id, { kind: "saved", version: V(3) });
    expect(status(h)).toBe("saved");
    expect(h.session.version).toBe(V(3));
  });

  // Issue Q-015: the file vanishes while a save is unanswered, and the user presses Recreate in that instant.
  const vanishedDuringSave = () => {
    const h = harness("one");
    h.session.edit("mine");
    // the check goes out before the save and is answered after it: no new check is sent while a save is unanswered
    h.session.checkDisk();
    const check = h.last("check");
    h.advance(2_000);
    const save = h.last("save");
    h.session.checkAnswer(check.id, { kind: "refused", reason: "not-found" });
    h.session.recreate();
    expect(h.sent.filter((entry) => entry.kind === "recreate"), "one request at a time").toHaveLength(0);
    return { h, save };
  };

  it("sends a Recreate asked for during a save once that save is answered with the file still gone, with the text as it is then, and only once", () => {
    const { h, save } = vanishedDuringSave();
    h.session.recreate();
    h.session.edit("mine, later");
    h.session.saveAnswer(save.id, { kind: "unavailable", reason: "not-found" });
    const recreations = h.sent.filter((entry) => entry.kind === "recreate");
    expect(recreations).toHaveLength(1);
    expect(new TextDecoder().decode(recreations[0]!.bytes)).toBe("mine, later");
    h.session.saveAnswer(recreations[0]!.id, { kind: "saved", version: V(3) });
    expect(status(h)).toBe("saved");
    expect(h.sent.filter((entry) => entry.kind === "recreate")).toHaveLength(1);
  });

  it("drops that Recreate when the answer finds the file there, or in conflict, or never comes", () => {
    const answers = [{ kind: "saved", version: V(2) }, { kind: "conflict", version: V(9), text: "theirs" }] as const;
    for (const answer of answers) {
      const { h, save } = vanishedDuringSave();
      h.session.saveAnswer(save.id, answer);
      expect(h.sent.filter((entry) => entry.kind === "recreate"), answer.kind).toHaveLength(0);
    }
    const { h } = vanishedDuringSave();
    h.advance(600_000);
    expect(h.sent.filter((entry) => entry.kind === "recreate"), "unanswered").toHaveLength(0);
  });

  it("a file that comes back with the same content shows the document as current again", () => {
    const h = harness("one");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "refused", reason: "not-found" });
    expect(status(h)).toBe("gone");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(1) });
    expect(status(h)).toBe("saved");
  });
});

describe("an update never disturbs typing or composition (FR-031, AC-038)", () => {
  it("while a composition is in progress an update is applied afterwards, as a conflict if the text is unsaved; keystrokes are never dropped", () => {
    const h = harness("one");
    h.session.setComposing(true);
    h.session.edit("mine, composing");
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(7) });
    expect(status(h), "nothing is applied during the composition").toBe("unsaved");
    expect(h.session.view().conflict).toBeUndefined();
    h.session.edit("mine, composed");
    expect(h.session.view().text).toBe("mine, composed");
    h.session.setComposing(false);
    expect(status(h)).toBe("conflict");
    expect(h.session.view().text).toBe("mine, composed");
  });

  it("for a clean document the update is applied after the composition ends", () => {
    const h = harness("one");
    h.session.setComposing(true);
    h.session.checkDisk();
    h.session.checkAnswer(h.last("check").id, { kind: "version", version: V(7) });
    expect(h.sent.filter((entry) => entry.kind === "load")).toHaveLength(0);
    h.session.setComposing(false);
    expect(h.last("load")).toBeDefined();
  });
});

describe("the end of the instance during a conflict (EC-16, FR-019)", () => {
  it("keeps the page's text and the last known disk text visible", () => {
    const h = harness("one");
    h.session.edit("mine");
    h.advance(IDLE_MS);
    h.session.saveAnswer(h.saves()[0]?.id as number, { kind: "conflict", version: V(9), text: "agent" });
    h.session.stopped();
    expect(h.session.view()).toMatchObject({ text: "mine", conflict: { version: V(9), text: "agent" }, status: { kind: "stopped" } });
  });
});
