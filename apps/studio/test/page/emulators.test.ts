import { describe, expect, it } from "vitest";
import { Emulators, type EmulatorHost, type EmulatorPort } from "../../src/page/terminal/emulators";

// Story v3.2/002, Slice 1 (VC-05; FR-004, FR-005): one emulator for each terminal, whatever shows it. The browser's part is a stand-in here; a live emulator is moved in `tests/browser`.

interface Element { name: string; at: string }
type Port = EmulatorPort & { disposed: boolean; tails: Array<(rows: string[]) => void> };

function setup() {
  const log: string[] = [];
  const escapes: Array<() => void> = [];
  const made: Element[] = [];
  const panes = new Map<string, Port>();
  const port = (): Port => {
    const tails: Array<(rows: string[]) => void> = [];
    return {
      disposed: false, tails, write: () => undefined, reset: () => undefined, resize: () => undefined, fit: () => undefined, onData: () => undefined, onFocus: () => undefined, onResize: () => undefined,
      size: () => ({ cols: 90, rows: 20 }), focus: () => undefined, paste: () => undefined, dispose() { this.disposed = true; },
      watchTail: (listener) => { tails.push(listener); return () => void tails.splice(tails.indexOf(listener), 1); },
    };
  };
  const host: EmulatorHost<Element> = {
    create: (onFocusEscape) => {
      const element = { name: `e${String(made.length + 1)}`, at: "parking" };
      made.push(element);
      escapes.push(onFocusEscape);
      log.push(`create ${element.name}`);
      return { element, port: port() };
    },
    show: (element, place) => { element.at = place.name; log.push(`show ${element.name} in ${place.name}`); },
    park: (element) => { element.at = "parking"; log.push(`park ${element.name}`); },
    remove: (element) => { element.at = "gone"; log.push(`remove ${element.name}`); },
  };
  const emulators = new Emulators(host, {
    registerPane: (id, pane) => { log.push(`register ${id}`); panes.set(id, pane as Port); },
    unregisterPane: (id) => { log.push(`unregister ${id}`); panes.get(id)?.dispose(); },
  });
  const place = (name: string): Element => ({ name, at: "" });
  return { emulators, log, made, escapes, panes, place, nothing: () => undefined };
}

describe("the page's emulators", () => {
  it("are made on the first view, registered once, and moved to the next view without being made again", () => {
    const { emulators, log, place, nothing } = setup();
    emulators.list(["a"]);
    const first = emulators.adopt("a", place("world"), nothing);
    first.release();
    const second = emulators.adopt("a", place("workbench"), nothing);
    expect(second.port).toBe(first.port);
    expect(log).toEqual(["create e1", "register a", "show e1 in world", "park e1", "show e1 in workbench"]);
  });

  it("keep one apart from another", () => {
    const { emulators, made, place, nothing } = setup();
    emulators.list(["a", "b"]);
    const a = emulators.adopt("a", place("left"), nothing);
    const b = emulators.adopt("b", place("right"), nothing);
    expect(a.port).not.toBe(b.port);
    a.release();
    expect(made.map((element) => element.at)).toEqual(["parking", "right"]);
  });

  it("go to a view that takes them before the old one lets go, whose release then changes nothing", () => {
    const { emulators, made, place, nothing } = setup();
    emulators.list(["a"]);
    const old = emulators.adopt("a", place("old"), nothing);
    emulators.adopt("a", place("new"), nothing);
    old.release();
    old.release();
    expect(made[0]?.at).toBe("new");
  });

  it("hand the focus to the view that shows them now, and to nothing while they wait", () => {
    const { emulators, escapes, place } = setup();
    emulators.list(["a"]);
    const said: string[] = [];
    const first = emulators.adopt("a", place("one"), () => void said.push("one"));
    escapes[0]?.();
    first.release();
    escapes[0]?.();
    emulators.adopt("a", place("two"), () => void said.push("two"));
    escapes[0]?.();
    expect(said).toEqual(["one", "two"]);
  });

  it("go on being read while they wait", () => {
    const { emulators, place, nothing } = setup();
    emulators.list(["a"]);
    const held = emulators.adopt("a", place("one"), nothing);
    const rows: string[][] = [];
    const stop = held.port.watchTail((tail) => void rows.push(tail));
    held.release();
    (held.port as Port).tails.forEach((tell) => tell(["still running"]));
    stop();
    expect(rows).toEqual([["still running"]]);
    expect((held.port as Port).tails).toEqual([]);
  });

  it("end once: at once when their terminal goes while they wait, and with their view when it still shows them", () => {
    const { emulators, log, panes, place, nothing } = setup();
    emulators.list(["waits", "shown"]);
    emulators.adopt("waits", place("one"), nothing).release();
    const shown = emulators.adopt("shown", place("two"), nothing);
    log.length = 0;
    emulators.list([]);
    expect(log).toEqual(["unregister waits", "remove e1"]);
    expect(panes.get("shown")?.disposed).toBe(false);
    shown.release();
    shown.release();
    emulators.list([]);
    expect(log).toEqual(["unregister waits", "remove e1", "unregister shown", "remove e2"]);
    expect(panes.get("shown")?.disposed).toBe(true);
  });

  it("never end while their terminal is listed, however often the list comes", () => {
    const { emulators, panes, place, nothing } = setup();
    emulators.list(["a"]);
    emulators.adopt("a", place("one"), nothing).release();
    emulators.list(["b", "a"]);
    emulators.list(["a"]);
    expect(panes.get("a")?.disposed).toBe(false);
  });
});
