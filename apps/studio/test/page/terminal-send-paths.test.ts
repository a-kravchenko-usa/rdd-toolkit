import { describe, expect, it } from "vitest";
import { TerminalController } from "../../src/page/terminal/controller";
import type { ControllerDeps, PanePort } from "../../src/page/terminal/controller";
import { isFocusEscape, openLink, safeLink } from "../../src/page/terminal/links";
import type { BrowserEnvironment } from "../../src/page/terminal/capability-store";
import { saveCapability } from "../../src/page/terminal/capability-store";
import type { Scheduler } from "../../src/page/connection";

// Story v2/004, slice 7 (FR-005, FR-007, FR-012, FR-019, FR-021; AC-006, AC-008 page, AC-021, AC-023): everything the page sends, through a fake terminal
// port, and what output can and cannot do. No browser is driven (plan PD-14); the xterm.js adapter is thin and its wiring is what is tested here.

const id = "ab".repeat(16);
const TICKET = "T".repeat(43);
const CAPABILITY = "C".repeat(43);

class FakeScheduler implements Scheduler {
  now = 0;
  #next = 1;
  readonly #timers = new Map<number, { at: number; callback: () => void }>();
  set(callback: () => void, ms: number): unknown {
    const handle = this.#next++;
    this.#timers.set(handle, { at: this.now + ms, callback });
    return handle;
  }
  clear(handle: unknown): void {
    this.#timers.delete(handle as number);
  }
  advance(ms: number): void {
    this.now += ms;
    for (const [handle, timer] of [...this.#timers]) {
      if (timer.at > this.now) continue;
      this.#timers.delete(handle);
      timer.callback();
    }
  }
}

class FakePort implements PanePort {
  written: Array<string | Uint8Array> = [];
  resets = 0;
  disposed = false;
  cols = 100;
  rows = 30;
  #data: Array<(data: string) => void> = [];
  #focus: Array<() => void> = [];
  #resize: Array<(cols: number, rows: number) => void> = [];
  pendingDone: Array<() => void> = [];
  write(data: Uint8Array | string, done?: () => void): void {
    this.written.push(data);
    if (done !== undefined) this.pendingDone.push(done);
  }
  reset(): void {
    this.resets += 1;
  }
  widths: Array<[number, number]> = [];
  fits = 0;
  resize(cols: number, rows: number): void {
    this.widths.push([cols, rows]);
  }
  fit(): void {
    this.fits += 1;
  }
  onData(listener: (data: string) => void): void {
    this.#data.push(listener);
  }
  onFocus(listener: () => void): void {
    this.#focus.push(listener);
  }
  onResize(listener: (cols: number, rows: number) => void): void {
    this.#resize.push(listener);
  }
  size(): { cols: number; rows: number } {
    return { cols: this.cols, rows: this.rows };
  }
  focus(): void {}
  pasted: string[] = [];
  // a paste reaches the controller as the emulator sends it: through its input event
  paste(text: string): void {
    this.pasted.push(text);
    this.typed(text);
  }
  dispose(): void {
    this.disposed = true;
  }
  // The emulator's own events:
  typed(data: string): void {
    this.#data.forEach((listener) => listener(data));
  }
  focused(): void {
    this.#focus.forEach((listener) => listener());
  }
  resized(cols: number, rows: number): void {
    this.cols = cols;
    this.rows = rows;
    this.#resize.forEach((listener) => listener(cols, rows));
  }
  flush(): void {
    for (const done of this.pendingDone.splice(0)) done();
  }
}

function setup(options: { ticket?: string | undefined; stored?: boolean } = {}) {
  const sent: Array<Record<string, unknown>> = [];
  const scheduler = new FakeScheduler();
  const data = new Map<string, string>();
  let changes = 0;
  const env: BrowserEnvironment = { hash: () => "", replaceAddress: () => undefined, currentPath: () => "/", storage: () => ({ getItem: (key) => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value), removeItem: (key) => void data.delete(key) }) };
  if (options.stored === true) saveCapability(env, "inst", CAPABILITY);
  const deps: ControllerDeps = { send: (text) => void sent.push(JSON.parse(text) as Record<string, unknown>), scheduler, changed: () => void (changes += 1), instance: "inst", env, ticket: options.ticket, defaultSize: () => ({ cols: 100, rows: 30 }) };
  const controller = new TerminalController(deps);
  const list = (...ids: Array<[string, string]>): void => controller.receive({ type: "terminals", status: "available", items: ids.map(([sessionId, state]) => ({ id: sessionId, label: "Terminal 1", state })) });
  return { controller, sent, scheduler, data, env, list, changes: () => changes };
}

describe("the handshake: the first message of every connection (FR-018, PD-4)", () => {
  it("claims the launch's ticket on the first connection, once, then keeps the capability it receives in this origin's storage", () => {
    const page = setup({ ticket: TICKET });
    expect(JSON.parse(page.controller.channelOpened() ?? "")).toEqual({ type: "claim", ticket: TICKET });
    page.controller.receive({ type: "capability", value: CAPABILITY });
    expect(JSON.parse(page.data.get("rdd-studio-terminal") ?? "")).toEqual({ instance: "inst", value: CAPABILITY });
    // A reload: no ticket, the stored capability is presented first.
    page.controller.channelClosed(false);
    expect(JSON.parse(page.controller.channelOpened() ?? "")).toEqual({ type: "auth", capability: CAPABILITY });
  });

  it("presents the stored capability as the first message on a reload, a second window and a restored channel", () => {
    const page = setup({ stored: true });
    for (let connection = 0; connection < 3; connection += 1) {
      expect(JSON.parse(page.controller.channelOpened() ?? "")).toEqual({ type: "auth", capability: CAPABILITY });
      page.controller.channelClosed(false);
    }
  });

  it("sends nothing and asks for a restart when the page has no ticket and nothing stored, and when a ticket's connection ended before the capability arrived", () => {
    const none = setup();
    expect(none.controller.channelOpened()).toBeUndefined();
    expect(none.controller.model.access).toBe("needs-restart");
    expect(none.controller.model.status).toContain("run `rdd studio` again");
    const lost = setup({ ticket: TICKET });
    expect(lost.controller.channelOpened()).toBeDefined();
    lost.controller.channelClosed(false);
    expect(lost.controller.channelOpened()).toBeUndefined();
    expect(lost.controller.model.access).toBe("needs-restart");
  });

  it("forgets the capability when the server refuses it and when the instance stopped, and sends no terminal message afterwards", () => {
    const refused = setup({ stored: true });
    refused.controller.channelOpened();
    refused.controller.receive({ type: "refused" });
    expect(refused.data.size).toBe(0);
    expect(refused.controller.model.access).toBe("needs-restart");
    const stopped = setup({ stored: true });
    stopped.controller.channelOpened();
    stopped.controller.channelClosed(true);
    expect(stopped.data.size).toBe(0);
    stopped.controller.newTerminal();
    expect(stopped.sent).toEqual([]);
  });

  it("never sends the ticket or the capability anywhere but as that first message", () => {
    const page = setup({ ticket: TICKET });
    page.controller.channelOpened();
    page.controller.receive({ type: "capability", value: CAPABILITY });
    page.list([id, "running"]);
    const port = new FakePort();
    page.controller.registerPane(id, port);
    port.focused();
    port.typed("ls\r");
    port.resized(120, 40);
    page.scheduler.advance(100);
    expect(JSON.stringify(page.sent)).not.toContain(TICKET);
    expect(JSON.stringify(page.sent)).not.toContain(CAPABILITY);
  });
});

describe("what reaches a session (FR-021, AC-023): only the keyboard, pastes and the emulator's answers, all through its input event", () => {
  function ready() {
    const page = setup({ stored: true });
    page.controller.channelOpened();
    page.list([id, "running"]);
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.sent.length = 0;
    return { page, port };
  }

  it("attaches a tab when the list says it exists, and again after a reconnection", () => {
    const page = setup({ stored: true });
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.controller.channelOpened();
    page.list([id, "running"]);
    expect(page.sent).toEqual([{ type: "attach", session: id }]);
    page.controller.channelClosed(false);
    page.controller.channelOpened();
    page.list([id, "running"]);
    expect(page.sent.filter((message) => message["type"] === "attach")).toHaveLength(2);
  });

  it("activates the session on the user's first gesture, once, and sends the size the page shows", () => {
    const { page, port } = ready();
    port.focused();
    port.focused();
    expect(page.sent).toEqual([{ type: "activate", session: id }, { type: "resize", session: id, cols: 100, rows: 30 }]);
  });

  it("sends typed text and an emulator's reply identically as input, activating first, in order", () => {
    const { page, port } = ready();
    port.typed("ls");
    port.typed("\x1b[1;1R");
    expect(page.sent.map((message) => message["type"])).toEqual(["activate", "resize", "input", "input"]);
    expect(page.sent.filter((message) => message["type"] === "input").map((message) => message["data"])).toEqual(["ls", "\x1b[1;1R"]);
  });

  it("cuts a large paste into 32 KiB messages without splitting a character, and refuses a paste over 4 MiB visibly, sending nothing", () => {
    const { page, port } = ready();
    const paste = "😀".repeat(30_000);
    port.typed(paste);
    const inputs = page.sent.filter((message) => message["type"] === "input").map((message) => message["data"] as string);
    expect(inputs.join("")).toBe(paste);
    for (const piece of inputs) expect(new TextEncoder().encode(piece).length).toBeLessThanOrEqual(32 * 1024);
    page.sent.length = 0;
    port.typed("a".repeat(4 * 1024 * 1024 + 1));
    expect(page.sent).toEqual([]);
    expect(page.controller.model.status).toBe("That paste is larger than 4 MiB: it was refused and nothing was sent.");
  });

  it("sends nothing while the channel is lost, and nothing to an ended session", () => {
    const { page, port } = ready();
    page.controller.receive({ type: "terminals", status: "available", items: [{ id, label: "Terminal 1", state: "ended", exit: { code: 0 } }] });
    port.typed("x");
    expect(page.sent).toEqual([]);
    page.list([id, "running"]);
    page.controller.channelClosed(false);
    port.typed("x");
    expect(page.sent).toEqual([]);
  });

  it("coalesces size changes over 100 ms and sends only the last one, and only when it differs from the last sent", () => {
    const { page, port } = ready();
    port.focused();
    page.sent.length = 0;
    for (let i = 0; i < 100; i += 1) port.resized(60 + (i % 30), 20 + (i % 10));
    port.resized(90, 25);
    expect(page.sent).toEqual([]);
    page.scheduler.advance(100);
    expect(page.sent).toEqual([{ type: "resize", session: id, cols: 90, rows: 25 }]);
    port.resized(90, 25);
    page.scheduler.advance(100);
    expect(page.sent).toHaveLength(1);
  });

  it("only ever sends the messages of the protocol that the user's actions and events produce", () => {
    const { page, port } = ready();
    page.controller.newTerminal();
    page.controller.requestClose(id);
    port.focused();
    port.typed("a");
    port.resized(80, 24);
    page.scheduler.advance(100);
    const kinds = new Set(page.sent.map((message) => message["type"]));
    expect([...kinds].sort()).toEqual(["activate", "close", "create", "input", "resize"]);
    expect(page.sent.find((message) => message["type"] === "create")).toEqual({ type: "create", cols: 100, rows: 30 });
    expect(page.sent.find((message) => message["type"] === "close")).toEqual({ type: "close", session: id, confirmed: false });
  });
});

describe("the screen and the output (FR-006, FR-012, FR-008)", () => {
  it("replaces the screen with a snapshot and writes output frames in order, acknowledging in 32 KiB steps once the emulator has processed them", () => {
    const page = setup({ stored: true });
    page.controller.channelOpened();
    page.list([id, "running"]);
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.sent.length = 0;
    page.controller.receive({ type: "snapshot", session: id, data: "SCREEN", cols: 100, rows: 30, truncated: false });
    expect(port.resets).toBe(1);
    expect(port.written).toEqual(["SCREEN"]);
    const frame = (payload: Uint8Array): Uint8Array => new Uint8Array([1, ...Buffer.from(id, "hex"), ...payload]);
    page.controller.receiveFrame(frame(new Uint8Array(20_000).fill(65)));
    page.controller.receiveFrame(frame(new Uint8Array(20_000).fill(66)));
    expect(page.sent.filter((message) => message["type"] === "ack")).toEqual([]);
    port.flush();
    expect(page.sent.filter((message) => message["type"] === "ack")).toEqual([{ type: "ack", session: id, bytes: 40_000 }]);
    expect((port.written[1] as Uint8Array)[0]).toBe(65);
    expect((port.written[2] as Uint8Array)[0]).toBe(66);
  });

  it("replays a snapshot at the width it was drawn at, and fits the view only after it is drawn", () => {
    const page = setup({ stored: true });
    page.controller.channelOpened();
    page.list([id, "running"]);
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.controller.receive({ type: "snapshot", session: id, data: "SCREEN", cols: 120, rows: 40, truncated: false });
    expect(port.widths).toEqual([[120, 40]]);
    expect(port.written).toEqual(["SCREEN"]);
    expect(port.fits).toBe(0);
    port.flush();
    expect(port.fits).toBe(1);
  });

  it("ignores a frame for a tab it does not show, and a message it cannot validate", () => {
    const page = setup({ stored: true });
    page.controller.channelOpened();
    page.list([id, "running"]);
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.controller.receiveFrame(new Uint8Array([1, ...Buffer.from("cd".repeat(16), "hex"), 65]));
    page.controller.receiveFrame(new Uint8Array([9, 9, 9]));
    page.controller.receive({ type: "snapshot", session: "bad", data: "x" });
    page.controller.receive({ rubbish: true });
    expect(port.written).toEqual([]);
  });

  it("releases a pane when its tab goes", () => {
    const page = setup({ stored: true });
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.controller.unregisterPane(id);
    expect(port.disposed).toBe(true);
  });
});

describe("what output can do (FR-019, AC-021)", () => {
  it("opens a link only for http and https, with no opener and no referrer, and never opens javascript:, data:, file: or malformed addresses", () => {
    const opened: unknown[][] = [];
    const open = (...args: [string, string, string]): void => void opened.push(args);
    expect(openLink("https://example.com/a?b=1", open)).toBe(true);
    expect(openLink("http://localhost:3000/", open)).toBe(true);
    expect(opened).toEqual([["https://example.com/a?b=1", "_blank", "noopener,noreferrer"], ["http://localhost:3000/", "_blank", "noopener,noreferrer"]]);
    for (const hostile of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<script>1</script>", "file:///etc/passwd", "ftp://example.com", "//example.com", "example.com", "", "https:", "vbscript:x", "blob:https://example.com/x"]) {
      expect(safeLink(hostile), hostile).toBeUndefined();
      expect(openLink(hostile, open), hostile).toBe(false);
    }
    expect(opened).toHaveLength(2);
  });

  it("moves focus out of a terminal only for Control+Shift+Escape", () => {
    const key = (init: Partial<{ key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }>) => ({ key: "Escape", ctrlKey: true, shiftKey: true, altKey: false, metaKey: false, ...init });
    expect(isFocusEscape(key({}))).toBe(true);
    expect(isFocusEscape(key({ ctrlKey: false }))).toBe(false);
    expect(isFocusEscape(key({ shiftKey: false }))).toBe(false);
    expect(isFocusEscape(key({ altKey: true }))).toBe(false);
    expect(isFocusEscape(key({ key: "Tab" }))).toBe(false);
  });
});

describe("the terminal a command started is selected, so that the focus goes into it (Story v2/010, FR-019)", () => {
  const first = "1".repeat(32);
  const second = "2".repeat(32);

  it("selects it at once when the list holds it, and as soon as the list does when it does not yet", () => {
    const page = setup({ stored: true });
    page.list([first, "running"]);
    page.controller.selectWhenListed(second);
    expect(page.controller.model.selected).toBe(first);
    page.list([first, "running"], [second, "running"]);
    expect(page.controller.model.selected).toBe(second);
    page.controller.selectWhenListed(first);
    expect(page.controller.model.selected).toBe(first);
  });

  it("is given up when the user takes another terminal first", () => {
    const page = setup({ stored: true });
    page.list([first, "running"]);
    page.controller.selectWhenListed(second);
    page.controller.select(first);
    page.list([first, "running"], [second, "running"]);
    expect(page.controller.model.selected).toBe(first);
  });
});

describe("naming a terminal (Minor Enhancement: editable terminal names)", () => {
  function ready() {
    const page = setup({ stored: true });
    page.controller.channelOpened();
    page.list([id, "running"]);
    const port = new FakePort();
    page.controller.registerPane(id, port);
    page.sent.length = 0;
    return { page, port };
  }

  it("sends only a rename of that terminal, trimmed, and nothing reaches the program", () => {
    const { page, port } = ready();
    expect(page.controller.rename(id, "  Release notes  ")).toBe(true);
    expect(page.sent).toEqual([{ type: "label", session: id, name: "Release notes" }]);
    expect(port.pasted).toEqual([]);
    expect(page.sent.filter((message) => message["type"] === "input" || message["type"] === "close" || message["type"] === "resize")).toEqual([]);
  });

  it.each(["", "   ", "\t\n", "two\nlines", "bell\u0007", "x".repeat(61), "\ud800"])("refuses %j and sends nothing", (text) => {
    const { page } = ready();
    expect(page.controller.rename(id, text)).toBe(false);
    expect(page.sent).toEqual([]);
  });

  it("accepts the longest name, and refuses a terminal it does not hold", () => {
    const { page } = ready();
    expect(page.controller.rename(id, "é".repeat(60))).toBe(true);
    expect(page.controller.rename("0".repeat(32), "Name")).toBe(false);
    expect(page.sent).toEqual([{ type: "label", session: id, name: "é".repeat(60) }]);
  });
});
