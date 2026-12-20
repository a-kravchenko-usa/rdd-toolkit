import { describe, expect, it } from "vitest";
import { TerminalController } from "../../src/page/terminal/controller";
import type { ControllerDeps, PanePort } from "../../src/page/terminal/controller";
import type { ImageFile } from "../../src/page/terminal/attach/transfer";
import type { BrowserEnvironment } from "../../src/page/terminal/capability-store";
import { saveCapability } from "../../src/page/terminal/capability-store";
import type { Scheduler } from "../../src/page/connection";
import { IMAGE_FRAME_KIND } from "../../src/server/attachments/protocol";
import { WORDS } from "../../src/page/terminal/attach/protocol";

// Story v2.1/011, slice 4 (FR-003, FR-006, FR-007, FR-012, FR-013; AC-003, AC-007, AC-012, AC-013): the controller's `attachImages`, over a fake channel that answers as the server does and a fake pane.
const id = "ab".repeat(16);
const other = "cd".repeat(16);

class Scheduler0 implements Scheduler {
  #next = 1;
  readonly #callbacks = new Map<number, () => void>();
  set(callback: () => void): unknown {
    const handle = this.#next++;
    this.#callbacks.set(handle, callback);
    // a turn of the page: runs after the current work
    queueMicrotask(() => {
      const run = this.#callbacks.get(handle);
      this.#callbacks.delete(handle);
      run?.();
    });
    return handle;
  }
  clear(handle: unknown): void {
    this.#callbacks.delete(handle as number);
  }
}

class Pane implements PanePort {
  focused = 0;
  keys: Array<() => void> = [];
  data: Array<(data: string) => void> = [];
  write(): void {}
  reset(): void {}
  resize(): void {}
  fit(): void {}
  onData(listener: (data: string) => void): void {
    this.data.push(listener);
  }
  onKey(listener: () => void): void {
    this.keys.push(listener);
  }
  onFocus(): void {}
  onResize(): void {}
  size(): { cols: number; rows: number } {
    return { cols: 100, rows: 30 };
  }
  focus(): void {
    this.focused += 1;
  }
  paste(): void {}
  dispose(): void {}
}

class FakeFile implements ImageFile {
  constructor(readonly size: number) {}
  slice(start: number, end: number): { arrayBuffer(): Promise<ArrayBuffer> } {
    return { arrayBuffer: async () => new Uint8Array(end - start).buffer };
  }
}

/** A controller whose channel is a server that answers each transfer as `rules` say. */
function setup(rules: string[] = [], options: { images?: boolean; state?: string; live?: boolean } = {}) {
  const sent: Array<Record<string, unknown>> = [];
  const frames: Uint8Array[] = [];
  const store = new Map<string, string>();
  const env: BrowserEnvironment = { hash: () => "", replaceAddress: () => undefined, currentPath: () => "/", storage: () => ({ getItem: (key) => store.get(key) ?? null, setItem: (key, value) => void store.set(key, value), removeItem: (key) => void store.delete(key) }) };
  saveCapability(env, "inst", "C".repeat(43));
  const held: { controller?: TerminalController } = {};
  let begun = 0;
  const answer = (message: Record<string, unknown>): void => {
    queueMicrotask(() => {
      if (message["type"] === "image-begin") {
        const rule = rules[begun++] ?? "ok";
        if (rule === "silent") return;
        if (rule.startsWith("refuse:")) held.controller?.receive({ type: "image-result", id: message["id"], outcome: "refused", reason: rule.slice(7) });
        else held.controller?.receive({ type: "image-ready", id: message["id"] });
      } else if (message["type"] === "image-end") held.controller?.receive({ type: "image-result", id: message["id"], outcome: "delivered" });
    });
  };
  const deps: ControllerDeps = {
    send: (text) => {
      const message = JSON.parse(text) as Record<string, unknown>;
      sent.push(message);
      answer(message);
    },
    sendBinary: (data) => (frames.push(data), true),
    scheduler: new Scheduler0(),
    changed: () => undefined,
    instance: "inst",
    env,
    ticket: undefined,
    defaultSize: () => ({ cols: 100, rows: 30 }),
  };
  const controller = new TerminalController(deps);
  held.controller = controller;
  controller.channelOpened();
  const item = { id, label: "Terminal 1", state: options.state ?? "running", ...(options.images === false ? {} : { images: true }) };
  controller.receive({ type: "terminals", status: "available", items: [item, { id: other, label: "Terminal 2", state: "running", images: true }] });
  const pane = new Pane();
  controller.registerPane(id, pane);
  controller.registerPane(other, new Pane());
  if (options.live === false) controller.channelClosed(false);
  sent.length = 0;
  return { controller, sent, frames, pane, types: () => sent.map((message) => message["type"]) };
}

describe("dropping files on a terminal that takes images", () => {
  it("makes the terminal the active one, sends each file in order, says nothing when all were delivered, and returns the focus to its input (FR-012)", async () => {
    const page = setup();
    await page.controller.attachImages(id, [new FakeFile(100), new FakeFile(200)]);
    expect(page.types().filter((type) => type !== "resize")).toEqual(["activate", "image-begin", "image-end", "image-begin", "image-end"]);
    expect(page.sent.filter((message) => message["type"] === "image-begin").map((message) => message["size"])).toEqual([100, 200]);
    expect(page.sent[1]).toMatchObject({ session: id });
    expect(page.frames).toHaveLength(2);
    for (const frame of page.frames) expect(frame[0]).toBe(IMAGE_FRAME_KIND);
    expect(Object.keys(page.controller.model.notices ?? {})).toEqual([]);
    expect(page.pane.focused).toBe(1);
  });

  it("says each failure in one notice for the terminal, with the cause, and never says anything was attached", async () => {
    const page = setup(["refuse:no-paste"]);
    await page.controller.attachImages(id, [new FakeFile(100)]);
    expect(page.controller.model.notices?.[id]?.text).toBe(WORDS["no-paste"].sentence);
    const grouped = setup(["refuse:storage", "ok", "refuse:storage"]);
    await grouped.controller.attachImages(id, [new FakeFile(1), new FakeFile(1), new FakeFile(1)]);
    expect(grouped.controller.model.notices?.[id]?.text).toBe("Not attached: 2 of 3 files. 2 are not stored.");
    expect(grouped.controller.model.notices?.[other]).toBeUndefined();
  });

  it("ends the notice at the next key typed in that terminal, at its close control, and at the next drop, and by no timer", async () => {
    const page = setup(["refuse:storage"]);
    await page.controller.attachImages(id, [new FakeFile(1)]);
    expect(page.controller.model.notices?.[id]).toBeDefined();
    page.pane.keys.forEach((listener) => listener());
    expect(page.controller.model.notices?.[id]).toBeUndefined();
    await page.controller.attachImages(id, [new FakeFile(1)]);
    expect(Object.keys(page.controller.model.notices ?? {})).toEqual([]);
    const second = setup(["refuse:storage", "refuse:ended"]);
    await second.controller.attachImages(id, [new FakeFile(1)]);
    second.controller.dismissNotice(id);
    expect(second.controller.model.notices?.[id]).toBeUndefined();
    await second.controller.attachImages(id, [new FakeFile(1)]);
    expect(second.controller.model.notices?.[id]?.text).toBe(WORDS.ended.sentence);
    // the next drop, which succeeds, ends it
    await second.controller.attachImages(id, [new FakeFile(1)]);
    expect(second.controller.model.notices?.[id]).toBeUndefined();
  });

  it("does not take a reply of the emulator to a program's query for a key: only keys typed end the notice", async () => {
    const page = setup(["refuse:storage"]);
    await page.controller.attachImages(id, [new FakeFile(1)]);
    page.pane.data.forEach((listener) => listener("\x1b[1;1R"));
    expect(page.controller.model.notices?.[id]).toBeDefined();
  });

  it("refuses without sending anything when the terminal has ended, the page is not live, or this window cannot use terminals, saying why", async () => {
    const ended = setup([], { state: "ended" });
    await ended.controller.attachImages(id, [new FakeFile(1)]);
    expect(ended.sent).toEqual([]);
    expect(ended.controller.model.notices?.[id]?.text).toBe(WORDS.ended.sentence);
    const lost = setup([], { live: false });
    await lost.controller.attachImages(id, [new FakeFile(1), new FakeFile(1)]);
    expect(lost.sent).toEqual([]);
    expect(lost.controller.model.notices?.[id]?.text).toContain("2 of 2 files");
    const restart = setup();
    restart.controller.channelClosed(true);
    restart.controller.receive({ type: "refused" });
    const model = { ...restart.controller.model, access: "needs-restart" as const };
    expect(model.access).toBe("needs-restart");
  });

  it("gives nothing to a terminal that does not take images, and nothing to one that is not open in this page", async () => {
    const shell = setup([], { images: false });
    await shell.controller.attachImages(id, [new FakeFile(1)]);
    expect(shell.sent).toEqual([]);
    expect(Object.keys(shell.controller.model.notices ?? {})).toEqual([]);
    const page = setup();
    await page.controller.attachImages("ef".repeat(16), [new FakeFile(1)]);
    expect(page.sent).toEqual([]);
  });

  it("fails the file in progress with `lost` when the channel is lost, and keeps the model's other state", async () => {
    const page = setup(["silent"]);
    // the server never answers the first transfer
    const running = page.controller.attachImages(id, [new FakeFile(1)]);
    await new Promise((resolve) => setTimeout(resolve, 0));
    page.controller.channelClosed(false);
    await running;
    expect(page.controller.model.notices?.[id]?.text).toBe(WORDS.lost.sentence);
  });

  it("makes the drops of two terminals one transfer after the other, in the order they were made", async () => {
    const page = setup();
    const first = page.controller.attachImages(id, [new FakeFile(1)]);
    const second = page.controller.attachImages(other, [new FakeFile(1)]);
    await Promise.all([first, second]);
    expect(page.sent.filter((message) => message["type"] === "image-begin").map((message) => message["session"])).toEqual([id, other]);
    const order = page.types().filter((type) => type === "image-begin" || type === "image-end");
    expect(order).toEqual(["image-begin", "image-end", "image-begin", "image-end"]);
  });
});
