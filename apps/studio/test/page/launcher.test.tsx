import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
import { LauncherController } from "../../src/page/launcher/controller.js";
import { LauncherDrawing, LauncherObject, objectLayout } from "../../src/page/launcher/LauncherObject.js";
import { LauncherPanelBody, type LauncherPart } from "../../src/page/launcher/LauncherWindows.js";
import { parseLauncherReply, type LauncherView } from "../../src/page/launcher/protocol.js";
import { BUILTINS } from "../../src/page/launcher/faces.js";
import { BUILTIN_ICONS } from "../../src/shared/launcher.js";

// Story v2.2/005, slice 4 (FR-001 to FR-003, FR-008; AC-001, AC-002, AC-007, AC-031): the launcher object and its interfaces as the page draws them, and its controller. Focus, keys, the
// transition and the layout are checked in real browsers (tests/browser).

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const place = "~/Applications";
const views: Record<LauncherView["state"], LauncherView> = {
  none: { state: "none", place },
  present: { state: "present", place, name: "My project", icon: { kind: "builtin", id: "leaf" }, created: "2026-12-20" },
  attention: { state: "attention", place, reason: "altered", name: "My project", icon: { kind: "default" }, created: "2026-12-20" },
  working: { state: "working", place },
  unavailable: { state: "unavailable", place, reason: "session" },
};

const kit = (view?: LauncherView): { controller: LauncherController; sent: string[] } => {
  const sent: string[] = [];
  const controller = new LauncherController({ send: (text) => (sent.push(text), true), sendBinary: () => true, picture: async () => undefined, changed: () => undefined });
  controller.setLive(true);
  if (view !== undefined) controller.receive({ type: "launcher-state", ...view });
  return { controller, sent };
};
const part = (controller: LauncherController): LauncherPart => ({ model: controller.model, controller });
const object = (controller: LauncherController): string => renderToStaticMarkup(<LauncherObject model={controller.model} theme="light" onPress={() => undefined} />);
const body = (controller: LauncherController): string => renderToStaticMarkup(<LauncherPanelBody part={part(controller)} project="my project" style={pastelIsometric.chrome.light.document} vars={{}} />);

describe("the object (FR-001, FR-002)", () => {
  it("is not there until the server has told the state", () => {
    expect(object(kit().controller)).toBe("");
  });

  it.each([
    ["none", "Make a launcher", "Make a launcher. Project launcher: none yet. Opens the creation interface."],
    ["present", "My project", "My project. Project launcher: present. Opens launcher management."],
    ["attention", "Needs attention: altered", "Needs attention: altered. Project launcher. Opens launcher management."],
    ["working", "Working", "Working. Project launcher: an operation is under way."],
    ["unavailable", "Launcher unavailable", "Launcher unavailable. Project launcher: unavailable, there is no graphical session. Opens the reason."],
  ] as const)("says %s in words on the plate, which begin its accessible name", (state, words, name) => {
    const markup = object(kit(views[state]).controller);
    expect(markup).toContain(`>${words}</text>`);
    expect(markup).toContain(`aria-label="${name}"`);
    expect(markup).toContain(`data-state="${state}"`);
    expect(name.startsWith(words)).toBe(true);
  });

  it("marks what needs attention or is off with a badge besides the words, and shows the chosen icon once there is one", () => {
    const drawing = (view: LauncherView, pending = false): string => renderToStaticMarkup(<LauncherDrawing view={view} theme="dark" pending={pending} />);
    expect(drawing(views.attention)).toContain('data-badge="attention"');
    expect(drawing(views.unavailable)).toContain('data-badge="unavailable"');
    expect(drawing(views.present)).toContain('data-face="leaf"');
    expect(drawing(views.present, true)).not.toContain("data-face");
    expect(drawing(views.none)).not.toContain("data-face");
  });

  it("cuts a long name on the plate and keeps the whole of it in the accessible name", () => {
    const long = "W".repeat(60);
    const view: LauncherView = { ...views.present, name: long };
    expect(objectLayout(view).words.endsWith("…") || objectLayout(view).words === long).toBe(true);
    expect(object(kit(view).controller)).toContain(`aria-label="${long}. Project launcher`);
  });

  it("offers every built-in icon the Toolkit ships, and no other", () => {
    expect(BUILTINS.map((item) => item.id)).toEqual([...BUILTIN_ICONS]);
  });
});

describe("pressing it (FR-002, FR-003)", () => {
  it("opens the creation interface, the facts or the reason by the state, and does nothing while working", () => {
    for (const [state, panel] of [["none", "create"], ["present", "info"], ["attention", "info"], ["unavailable", "why"], ["working", "closed"]] as const) {
      const { controller } = kit(views[state]);
      controller.press();
      expect(controller.model.panel, state).toBe(panel);
    }
  });

  it("asks the server to read the launcher again when management opens", () => {
    const { controller, sent } = kit(views.present);
    controller.press();
    expect(sent).toEqual(['{"type":"launcher-look"}']);
  });

  it("sends nothing until Create, then once, and says why nothing was made", () => {
    const { controller, sent } = kit(views.none);
    controller.press();
    expect(sent).toEqual([]);
    controller.create("Docs", { kind: "default" });
    controller.create("Docs", { kind: "default" });
    expect(sent).toEqual(['{"type":"launcher-create","name":"Docs","icon":{"kind":"default"}}']);
    controller.receive({ type: "launcher-result", operation: "create", outcome: "refused", reason: "exists" });
    expect(controller.model).toMatchObject({ panel: "create", sending: false, refusal: "There is already an item with that name in ~/Applications. Choose another name.", arrivals: 0 });
    controller.create("Docs 2", { kind: "default" });
    expect(controller.model.refusal).toBeUndefined();
    controller.receive({ type: "launcher-result", operation: "create", outcome: "failed" });
    expect(controller.model.refusal).toContain("Nothing Studio made was left behind.");
  });

  it("on success closes the interface, counts an arrival and announces what was made", () => {
    const { controller } = kit(views.none);
    controller.press();
    controller.create(" Docs ", { kind: "default" });
    controller.receive({ type: "launcher-result", operation: "create", outcome: "done", madeFolder: true });
    expect(controller.model).toMatchObject({ panel: "closed", sending: false, arrivals: 1, announce: "Made ~/Applications, which did not exist, and “Docs” in it. Studio checked that it is in place." });
  });

  it("shows nothing it cannot verify once the channel or the capability is lost", () => {
    const { controller } = kit(views.present);
    controller.press();
    controller.setLive(false);
    expect(controller.model.view).toBeUndefined();
    expect(controller.model.panel).toBe("closed");
  });

  it("takes only the two kinds of reply", () => {
    for (const reply of [null, { type: "launcher-state", state: "maybe", place }, { type: "launcher-state", state: "none" }, { type: "launcher-result", operation: "destroy", outcome: "done" }, { type: "other" }]) expect(parseLauncherReply(reply)).toBeUndefined();
  });
});

describe("the interfaces (FR-003, AC-002, AC-031)", () => {
  it("the creation interface names the project's folder by default, the default icon, the one fixed place in a sentence and no control for a place", () => {
    const { controller } = kit(views.none);
    controller.press();
    const markup = body(controller);
    expect(markup).toContain('value="my project"');
    expect(markup).toContain('aria-label="RDD Studio icon (default)" title="RDD Studio"');
    expect([...markup.matchAll(/role="radio"/g)]).toHaveLength(9);
    expect(markup).toContain("Will make “<b>my project</b>” in <b>~/Applications</b> (your own Applications folder), on this computer only.");
    expect(markup).toContain("It changes nothing in your project.");
    // the only file chooser is the icon's: there is no control for a place
    expect(markup).not.toMatch(/<select|Desktop/);
    expect([...markup.matchAll(/<input\b[^>]*type="file"[^>]*>/g)].map((match) => match[0])).toEqual([expect.stringContaining('accept="image/png"')]);
    expect([...markup.matchAll(/<input\b/g)]).toHaveLength(2);
  });

  it("the facts name the state, the place and the environment difference of a launcher-started Studio", () => {
    const { controller } = kit(views.attention);
    controller.press();
    const markup = body(controller);
    expect(markup).toContain("Needs attention: altered");
    expect(markup).toContain("Studio will not rename, replace or remove it.");
    expect(markup).toContain("<dd>~/Applications</dd>");
    expect(markup).toContain("do not see variables you export only in interactive shell startup files");
  });

  it("an unavailable launcher says why and what still works", () => {
    const { controller } = kit({ state: "unavailable", place, reason: "platform" });
    controller.press();
    expect(body(controller)).toContain("This computer is neither.");
  });
});

describe("an uploaded image (FR-005, PD-10)", () => {
  const file = (bytes: Uint8Array, name = "logo.png") => ({ name, size: bytes.length, arrayBuffer: async () => bytes.slice().buffer as ArrayBuffer });
  const bitmap = { width: 512, height: 512 } as ImageBitmap;
  const uploading = (): { controller: LauncherController; sent: string[]; frames: Uint8Array[] } => {
    const sent: string[] = [];
    const frames: Uint8Array[] = [];
    const controller = new LauncherController({ send: (text) => (sent.push(text), true), sendBinary: (data) => (frames.push(data), true), picture: async () => bitmap, changed: () => undefined });
    controller.setLive(true);
    controller.receive({ type: "launcher-state", ...views.none });
    controller.press();
    return { controller, sent, frames };
  };

  it("is sent as a beginning, pieces of at most 256 KiB in their own kind of frame, and an end; then offered as the icon", async () => {
    const { controller, sent, frames } = uploading();
    const bytes = new Uint8Array(600_000).fill(7);
    await controller.choose(file(bytes));
    expect(sent).toEqual(['{"type":"launcher-icon-begin","bytes":600000}', '{"type":"launcher-icon-end"}']);
    expect(frames.map((frame) => [frame[0], frame.length])).toEqual([[19, 262_145], [19, 262_145], [19, 75_713]]);
    controller.create("x", { kind: "upload" });
    expect(sent).toHaveLength(2);
    controller.receive({ type: "launcher-icon-result", outcome: "accepted", side: 512, bytes: 600_000 });
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.model).toMatchObject({ uploading: false, upload: { info: "logo.png · 512 × 512 · 586 KiB" } });
  });

  it("is refused with words, and one too large to send is not sent at all", async () => {
    const { controller, sent } = uploading();
    await controller.choose({ name: "big.png", size: 5 * 1024 * 1024 + 1, arrayBuffer: async () => new ArrayBuffer(0) });
    expect(sent).toEqual([]);
    expect(controller.model.iconRefusal).toBe("That image is larger than 5 MiB. Choose a smaller file.");
    await controller.choose(file(new Uint8Array([1])));
    controller.receive({ type: "launcher-icon-result", outcome: "refused", reason: "not-square" });
    expect(controller.model).toMatchObject({ uploading: false, iconRefusal: "That image is not square. Choose a square image." });
    expect(controller.model.upload).toBeUndefined();
  });

  it("is given up when the interface is closed", async () => {
    const { controller, sent } = uploading();
    await controller.choose(file(new Uint8Array([1])));
    controller.close();
    expect(sent.at(-1)).toBe('{"type":"launcher-icon-cancel"}');
    expect(controller.model).toMatchObject({ panel: "closed", uploading: false });
  });

  it("of the launcher that exists is put together from the server's pieces and drawn on the object", async () => {
    const { controller } = uploading();
    controller.receive({ type: "launcher-state", ...views.present, icon: { kind: "upload" } });
    controller.receive({ type: "launcher-icon-data", bytes: 4 });
    controller.receiveFrame(new Uint8Array([4, 1, 2]));
    expect(controller.model.picture).toBeUndefined();
    controller.receiveFrame(new Uint8Array([4, 3, 4]));
    await Promise.resolve();
    await Promise.resolve();
    expect(controller.model.picture).toBe(bitmap);
    expect(object(controller)).toContain('data-face="upload"');
    controller.receive({ type: "launcher-state", ...views.present });
    expect(controller.model.picture).toBeUndefined();
  });
});

// Story v2.2/005, slice 6 (FR-009 to FR-013; AC-008 to AC-011, AC-031): what management offers, and what the controller sends. Its panes, focus and keys are checked in real browsers.
describe("managing (FR-009 to FR-012)", () => {
  const attention = (reason: string): LauncherView => ({ ...views.attention, reason: reason as "altered" });
  const facts = (view: LauncherView): string => {
    const { controller } = kit(view);
    controller.press();
    return body(controller);
  };
  /** The actions offered, each with whether it can be used. */
  const offered = (markup: string): string[] => [...markup.matchAll(/<button type="button"([^>]*)>([^<]*)<\/button>/g)].map((match) => `${match[2]}${match[1]?.includes('disabled=""') === true ? " (off)" : ""}`);

  it.each([
    [views.present, ["Change icon", "Rename", "Reveal in Finder", "Remove…"]],
    [attention("missing"), ["Change icon (off)", "Rename (off)", "Reveal in Finder (off)", "Create again…", "Forget", "Remove…"]],
    [attention("altered"), ["Change icon (off)", "Rename (off)", "Reveal in Finder", "Create again…", "Forget", "Remove…"]],
    [attention("outdated"), ["Change icon (off)", "Rename (off)", "Reveal in Finder", "Repair", "Forget", "Remove…"]],
  ] as const)("offers by the state exactly what can be done (%#)", (view, actions) => {
    expect(offered(facts(view))).toEqual([...actions]);
  });

  it("says why it needs attention and what can be done next, and that the environment is not a terminal's", () => {
    const markup = facts(attention("outdated"));
    expect(markup).toContain("Needs attention: outdated");
    expect(markup).toContain("Repair rewrites it with the same name and icon.");
    expect(markup).toContain('aria-label="Icon: RDD Studio"');
  });

  // Issue Q-067: a record of another format is "outdated" with no name to repair from.
  it("offers to make a record of another format again, never to repair it", () => {
    const markup = facts({ state: "attention", reason: "outdated", place });
    expect(offered(markup)).toContain("Create again…");
    expect(offered(markup)).not.toContain("Repair");
    expect(markup).toContain("Create it again, or forget the record.");
    expect(markup).not.toContain("Repair rewrites it");
  });

  // Issue Q-066 (specification section 10): the window says that a launcher-started Studio stays.
  it("says that a Studio the launcher starts runs until it is stopped", () => {
    for (const view of [views.present, attention("missing")]) expect(facts(view)).toContain("keeps running, with or without an open page, until you stop it with Stop Studio");
  });

  it("names the file manager of the platform", () => {
    expect(offered(facts({ ...views.present, place: "~/.local/share/applications" }))).toContain("Show in file manager");
  });

  it("sends each change once, and a removal only as confirmed", () => {
    const { controller, sent } = kit(views.present);
    controller.press();
    sent.length = 0;
    controller.renameTo("  Manual ");
    controller.reveal();
    expect(sent).toEqual(['{"type":"launcher-rename","name":"  Manual "}']);
    controller.receive({ type: "launcher-result", operation: "rename", outcome: "done" });
    expect(controller.model).toMatchObject({ panel: "info", sending: false, notice: "Renamed to “Manual”. The system may take a moment to show the new name." });
    controller.remove();
    expect(sent.at(-1)).toBe('{"type":"launcher-remove","confirmed":true}');
    expect(controller.model.notice).toBeUndefined();
    controller.receive({ type: "launcher-result", operation: "remove", outcome: "done", detail: "left" });
    expect(controller.model).toMatchObject({ panel: "closed", announce: "The launcher was changed after Studio made it, so it was left where it is. Its record and icon copy are removed." });
  });

  it("keeps management open and says why when a change is not made", () => {
    const { controller } = kit(views.present);
    controller.press();
    controller.changeIcon({ kind: "builtin", id: "leaf" });
    controller.receive({ type: "launcher-result", operation: "change-icon", outcome: "failed" });
    expect(controller.model).toMatchObject({ panel: "info", refusal: "That could not be done. The launcher is as it was." });
    controller.renameTo("Taken");
    controller.receive({ type: "launcher-result", operation: "rename", outcome: "refused", reason: "exists" });
    expect(controller.model.refusal).toBe("There is already an item with that name in ~/Applications. Choose another name.");
  });

  it("creates again from the creation interface, with the launcher's name, and gives up nothing until Create", () => {
    const { controller, sent } = kit(attention("missing"));
    controller.press();
    sent.length = 0;
    controller.createAgain();
    expect(controller.model).toMatchObject({ panel: "create", again: true });
    expect(sent).toEqual([]);
    expect(body(controller)).toContain('value="My project"');
    controller.create("My project", { kind: "default" });
    expect(sent).toEqual(['{"type":"launcher-create-again","name":"My project","icon":{"kind":"default"}}']);
  });
});
