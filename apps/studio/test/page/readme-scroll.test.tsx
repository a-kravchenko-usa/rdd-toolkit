import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ConnectionStatus, ProjectIdentity } from "../../src/page/components";
import { Navigation, type HistoryEnvironment } from "../../src/page/documents/navigation.js";
import { README_PATH } from "../../src/page/documents/controller.js";
import { DocumentWindows } from "../../src/page/documents/windows.js";
import { initialObservation, viewOf, type Entry, type ObservationView } from "../../src/page/observation";
import { initialTerminals } from "../../src/page/terminal/terminals.js";
import { snapshotOf } from "@rdd-toolkit/presentation/snapshot";
import { INK_MS, InkClosing } from "@rdd-toolkit/presentation/windows";
import { WorldLayout, type WorldLayoutProps } from "../../src/page/WorldLayout.js";

// Story v3/008 (Project README Scroll): SC-001 (the scroll appears and opens the README, read-only), SC-002 (nothing is drawn or moved without a README, or with one that does not open) and
// SC-003 (the scroll widens no access: one fixed target, no new message). Static markup and a fake channel; no browser. Its look and place were approved in the Sandbox.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

// ---- the page's side: the availability and the open, over a fake channel ------------------------------------------------------------

interface Sent { id: number; type: string; path?: string; from?: string; targets?: string[] }

function windows() {
  const sent: Sent[] = [];
  let changes = 0;
  const history: Array<{ state: unknown; hash: string }> = [];
  const env: HistoryEnvironment = { state: () => history.at(-1)?.state, hash: () => history.at(-1)?.hash ?? "", push: (state: unknown, hash: string) => void history.push({ state, hash }), replace: (state: unknown, hash: string) => void (history[history.length - 1] = { state, hash }), onPop: () => () => undefined } as unknown as HistoryEnvironment;
  const w = new DocumentWindows({
    send: (text) => (sent.push(JSON.parse(text) as Sent), true),
    sendBinary: () => true,
    scheduler: { set: () => 1, clear: () => undefined },
    now: () => 0,
    changed: () => void (changes += 1),
    navigation: new Navigation(env, "inst"),
  });
  const answer = (id: number, state: unknown): void => w.receiveReply({ type: "doc-link-outcomes", id, outcomes: [state] });
  return { w, sent, answer, changes: () => changes };
}

describe("the README's availability (SC-001, SC-002, SC-003; FR-003, FR-004, FR-007, BR-1)", () => {
  it("asks the existing link check about the one fixed target, once at a time, and is available only when it opens", () => {
    const { w, sent, answer } = windows();
    expect(w.readmeAvailable).toBe(false);
    w.checkReadme();
    w.checkReadme();
    expect(sent).toEqual([{ type: "doc-links", id: expect.any(Number), from: README_PATH, targets: [README_PATH] }]);
    answer(sent[0]!.id, { state: "opens", kind: "linked-file" });
    expect(w.readmeAvailable).toBe(true);
    // asked again on a later occasion (focus, visibility), and the answer follows the project
    w.checkReadme();
    expect(sent).toHaveLength(2);
    answer(sent[1]!.id, { state: "not-found" });
    expect(w.readmeAvailable).toBe(false);
  });

  it("hides the scroll for every answer but \"opens\": not found, each blocked class, and a refusal", () => {
    for (const outcome of [{ state: "not-found" }, { state: "blocked", reason: "symbolic" }, { state: "blocked", reason: "too-large" }, { state: "blocked", reason: "not-text" }, { state: "blocked", reason: "not-regular" }, { state: "blocked", reason: "protected" }]) {
      const { w, sent, answer } = windows();
      w.checkReadme();
      answer(sent[0]!.id, outcome);
      expect(w.readmeAvailable, JSON.stringify(outcome)).toBe(false);
    }
    const { w, sent } = windows();
    w.checkReadme();
    w.receiveReply({ type: "doc-refused", id: sent[0]!.id, reason: "busy" });
    expect(w.readmeAvailable).toBe(false);
  });

  it("clears with the capability, asks nothing more without it, and a README that is gone is found at the next check", () => {
    const { w, sent, answer } = windows();
    w.checkReadme();
    answer(sent[0]!.id, { state: "opens", kind: "linked-file" });
    expect(w.readmeAvailable).toBe(true);
    w.capabilityLost();
    expect(w.readmeAvailable).toBe(false);
    w.checkReadme();
    expect(sent).toHaveLength(1);
  });

  it("opens the README in the pinned window through the ordinary open of the one path, and no other path is ever sent for it", async () => {
    const { w, sent } = windows();
    w.checkReadme();
    w.openReadme();
    await Promise.resolve();
    const paths = sent.flatMap((message) => [...(message.targets ?? []), ...(message.path === undefined ? [] : [message.path])]);
    expect(new Set(paths)).toEqual(new Set([README_PATH]));
    expect(sent.map((message) => message.type).sort()).toEqual(["doc-links", "doc-open"]);
  });
});

// ---- the world's side ---------------------------------------------------------------------------------------------------------------

const idle = (): void => undefined;
const viewport = { width: 1280, height: 800 };
const NOON_IN_SUMMER = new Date(2026, 6, 15, 12, 0, 0);
const dirEntry = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const cityView = (): ObservationView => ({ status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [], areas: [{ name: "knowledge", view: { presence: "present", node: dirEntry("knowledge", dirEntry("fundamental"), dirEntry("ongoing", dirEntry("v1"))) } }] });
const layout = (over: Partial<WorldLayoutProps> = {}): string => {
  const view = cityView();
  return renderToStaticMarkup(
    <WorldLayout
      now={NOON_IN_SUMMER}
      identity={<ProjectIdentity name="my project" root="/work/my project" />}
      connection={<ConnectionStatus state="connected" />}
      observed={viewOf(initialObservation(), "connected")}
      documents={[]}
      onCloseDocument={idle}
      onUnpinDocument={idle}
      terminal={{ model: { ...initialTerminals(), access: "ready", live: true }, bodyOf: () => null, onNew: idle, onClose: idle, onSelect: idle }}
      city={{ view, snapshot: snapshotOf(view.areas[0]!.view, "pending", { declared: null, bundled: null }), onOpen: idle }}
      viewport={viewport}
      {...over}
    />,
  );
};

describe("the scroll in the world (SC-001, SC-002; FR-001 to FR-003, FR-009 to FR-011)", () => {
  it("draws the scroll and a button named Project README only when the page gives the part", () => {
    const withIt = layout({ readme: { onOpen: idle } });
    expect(withIt).toContain('aria-label="Project README"');
    expect(withIt).toContain('title="Project README"');
    expect(withIt).toContain("data-readme-scroll");
    const without = layout();
    expect(without).not.toContain("Project README");
    expect(without).not.toContain("data-readme-scroll");
  });

  it("reserves nothing without a README: the world is the one drawn when no part is given at all", () => {
    expect(layout({ readme: undefined })).toBe(layout());
  });
});

// ---- the terminal's close ---------------------------------------------------------------------------------------------------------

const windowsCss = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../../packages/presentation/src/windows/windows.css"), "utf8");

describe("the ink-in-water close of a terminal (the Product Owner's direction of 2026-12-18; outside the Story's requirements)", () => {
  it("marks the wrapper of a closing cloud, adds no box of its own, and says how long it lasts", () => {
    expect(renderToStaticMarkup(<InkClosing closing={false}>x</InkClosing>)).toBe('<div style="display:contents">x</div>');
    expect(renderToStaticMarkup(<InkClosing closing>x</InkClosing>)).toBe('<div class="ink-closing" style="display:contents">x</div>');
    expect(INK_MS).toBe(550);
  });

  it("animates the cloud itself along one curve for the same length, takes no pointer, and is over at once under the reduced-motion preference", () => {
    expect(windowsCss).toMatch(/\.ink-closing > \* \{ animation: ink-away 550ms cubic-bezier\(0\.65, 0, 0\.35, 1\) forwards; pointer-events: none; \}/);
    expect(windowsCss).toMatch(/@keyframes ink-away \{ from \{[^}]*blur\(0\)[^}]*\} to \{[^}]*blur\(14px\)[^}]*opacity: 0[^}]*\} \}/);
    expect(windowsCss).toMatch(/prefers-reduced-motion: reduce\) \{ \.ink-closing > \* \{ animation: none; visibility: hidden; \} \}/);
  });
});
