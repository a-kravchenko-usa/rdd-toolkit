import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { ProjectIdentity } from "../../../src/page/components";
import type { CommandsController, CommandsModel } from "../../../src/page/commands/controller.js";
import { openDraft } from "../../../src/page/commands/composer.js";
import { snapshotOf } from "@rdd-toolkit/presentation/snapshot";
import type { Entry, ObservationView } from "../../../src/page/observation";
import { initialTerminals, type TerminalsModel } from "../../../src/page/terminal/terminals.js";
import { WorldLayout } from "../../../src/page/WorldLayout.js";
import { COMMANDS, planStory } from "./support.js";

// Story v2/010, slice 3 (VC-12, VC-16; FR-019, FR-023): the world page with the command dispatch, rendered statically.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
// the fixtures' folders are listed in the snapshot contract's order (Story v3/005, Slice 10)
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children: [...children].sort((a, b) => (a.name < b.name ? -1 : 1)) });
const view: ObservationView = {
  status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [],
  areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", dir("v2", file("v2.md"), dir("stories")))) } }],
};

const session = (id: string, label: string, started?: string) => ({ id: id.repeat(32), label, state: "running" as const, ...(started === undefined ? {} : { started }) });
const terminals: TerminalsModel = { ...initialTerminals(), access: "ready", live: true, sessions: [session("a", "Terminal 1"), session("b", "Terminal 2", "rdd-plan")], selected: "a".repeat(32) };

function page(model: Partial<CommandsModel> = {}): string {
  const full: CommandsModel = { serial: 0, connected: true, arrived: new Set(), commands: COMMANDS, ...model };
  const idle = (): void => undefined;
  return renderToStaticMarkup(
    <WorldLayout
      now={new Date(2026, 6, 15, 12)}
      identity={<ProjectIdentity name="p" root="/p" />}
      connection={<span />}
      documents={[]}
      onCloseDocument={idle}
      onUnpinDocument={idle}
      terminal={{ model: terminals, bodyOf: (id, options) => `<BODY ${id.slice(0, 1)} ${String(options.visible)}>`, onNew: idle, onClose: idle, onSelect: idle }}
      city={{ view, snapshot: snapshotOf(view.areas[0]!.view, "pending", { declared: null, bundled: null }), onOpen: idle }}
      commands={{ model: full, controller: {} as CommandsController }}
      viewport={{ width: 1440, height: 900 }}
    />,
  );
}

describe("the actions in the entries' list (FR-023)", () => {
  it("names each with its command, and with why it cannot be run when it cannot", () => {
    expect(page()).toContain(">New Version: action, starts /rdd-register-version</button>");
    expect(page()).toContain(">Report a defect: action, starts /rdd-fix</button>");
    const none = page({ commands: { type: "commands", status: "unavailable", reason: "no-integration" } });
    expect(none).toContain("New Version: action, starts /rdd-register-version; unavailable: the project records no agent integration<");
  });
});

describe("the composer and the terminal it starts (FR-019)", () => {
  it("lays the composer over the world only while a draft is out, with one polite place for what was started", () => {
    expect(page()).not.toContain('role="dialog"');
    expect(page({ draft: openDraft(planStory, COMMANDS), serial: 1 })).toContain('aria-label="Send /rdd-plan"');
    expect(page({ sentence: "Started Claude Code with /rdd-plan in Terminal 2" })).toContain('role="status" aria-live="polite"><p>Started Claude Code with /rdd-plan in Terminal 2</p>');
  });

  it("does not show the terminal it started while its sheet is still leaving", () => {
    const held = page({ held: "b".repeat(32), draft: { ...openDraft(planStory, COMMANDS), phase: "started" }, serial: 1 });
    expect(held).toContain('aria-label="Close terminal"');
    expect(held).toContain("&lt;BODY a true&gt;");
    expect(held).not.toContain("&lt;BODY b");
    expect(held).not.toContain("Started with /rdd-plan");
  });
});
