import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { snapshotOf } from "@rdd-toolkit/presentation/snapshot";
import type { Commands, Conversation } from "@rdd-toolkit/presentation/commands";
import { ProjectIdentity } from "../../../src/page/components";
import type { CommandsController, CommandsModel } from "../../../src/page/commands/controller.js";
import type { Entry, ObservationView } from "../../../src/page/observation";
import { initialTerminals } from "../../../src/page/terminal/terminals.js";
import { SessionsWindow } from "../../../src/page/sessions/SessionsWindow.js";
import { WorldLayout } from "../../../src/page/WorldLayout.js";
import { COMMANDS } from "../commands/support.js";

// Story v3/007, Slice 1 (FR-001 to FR-005, FR-007 (no deferred control); AC-001, AC-002, AC-004): the window's content and the world's archive cloud, rendered statically. The window is the
// dispatch form's own list: its order, its *Suggested* mark, its dots and its words. Opening, closing and focus are in the browser scenario SC-001.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const conversation = (id: string, state: Conversation["state"], extra: Partial<Conversation> = {}): Conversation => ({ id, agent: "claude-code", label: `Terminal ${id}`, started: "rdd-plan", state, ...extra });
const withConversations = (conversations: readonly Conversation[], extra: Partial<Extract<Commands, { status: "available" }>> = {}): Commands => ({ ...COMMANDS, conversations, ...extra });

const MIXED: readonly Conversation[] = [
  conversation("1", "running"),
  conversation("2", "reserved"),
  conversation("3", "ended-forcibly", { exit: { signal: "SIGHUP" } }),
  conversation("4", "ended-normally"),
  conversation("5", "ended-normally", { exit: { code: 2 } }),
];

describe("what the window shows (FR-003, FR-004, AC-002)", () => {
  const markup = renderToStaticMarkup(<SessionsWindow commands={withConversations(MIXED)} />);

  it("lists every conversation with its name, its agent and the form's own words", () => {
    expect(markup).toContain("5 sessions in this project");
    for (const id of ["1", "2", "3", "4", "5"]) expect(markup).toContain(`/rdd-plan · Terminal ${id}`);
    expect(markup).toContain("Claude Code");
    expect(markup).toContain("Terminal 1 is still running Claude Code: Send types the command into it");
    expect(markup).toContain("Terminal 2 is already being continued");
    expect(markup).toContain("Terminal 3 was ended forcibly (SIGHUP): its last turn may be incomplete");
    expect(markup).toContain("ended by itself (exit code 2)");
  });

  it("uses the form's dots and states, and its order: the newest that ended by itself first and suggested, then the rest newest first", () => {
    const states = [...markup.matchAll(/data-state="([a-z-]+)"/g)].map((match) => match[1]);
    // the form lists newest first: the book's order reversed, with the newest ended-by-itself first
    expect(states).toEqual(["ended-normally", "ended-normally", "ended-forcibly", "reserved", "running"]);
    expect((markup.match(/paper-row-dot/g) ?? []).length).toBe(5);
    expect((markup.match(/Suggested/g) ?? []).length).toBe(1);
    expect(markup.indexOf("Suggested")).toBeLessThan(markup.indexOf("Terminal 3 was ended forcibly"));
    expect(markup).toContain("paper-warning");
  });

  it("shows only the conversations of agents that are offered", () => {
    const stranger = renderToStaticMarkup(<SessionsWindow commands={withConversations([conversation("9", "ended-normally", { agent: "some-other-agent" })])} />);
    expect(stranger).not.toContain("Terminal 9");
    expect(stranger).toContain("No sessions in this project");
  });

  it("says in words what there is nothing to show: no session yet, an agent that has none, the commands unavailable, nothing known yet", () => {
    expect(renderToStaticMarkup(<SessionsWindow commands={withConversations([])} />)).toContain("Studio has started no session in this project that can be continued yet.");
    const codex = withConversations([], { agents: [...COMMANDS.agents, { ...COMMANDS.agents[0]!, id: "codex", displayName: "OpenAI Codex", continuationHint: "Resume it with codex resume." }] });
    expect(renderToStaticMarkup(<SessionsWindow commands={codex} />)).toContain("OpenAI Codex: Studio keeps no sessions for it, so there is nothing to show.");
    expect(renderToStaticMarkup(<SessionsWindow commands={{ type: "commands", status: "unavailable", reason: "no-integration" }} />)).toContain("Sessions cannot be shown: the project records no agent integration.");
    expect(renderToStaticMarkup(<SessionsWindow commands={undefined} />)).toContain("is not known yet");
  });

  it("offers no archive, restore or delete control, no stand-in for one, and no word for one (spec section 4)", () => {
    for (const text of [markup, renderToStaticMarkup(<SessionsWindow commands={withConversations([])} />)]) {
      expect(text).not.toMatch(/archiv|restor|delet|remov|trash/i);
      expect(text).not.toContain("<button");
    }
  });
});

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children: [...children].sort((a, b) => (a.name < b.name ? -1 : 1)) });
const view: ObservationView = {
  status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [],
  areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", dir("ongoing", dir("v2", file("v2.md"), dir("stories")))) } }],
};

function page(commands: CommandsModel | undefined, width = 1440): string {
  const idle = (): void => undefined;
  return renderToStaticMarkup(
    <WorldLayout
      now={new Date(2026, 6, 15, 12)}
      identity={<ProjectIdentity name="p" root="/p" />}
      connection={<span />}
      documents={[]}
      onCloseDocument={idle}
      onUnpinDocument={idle}
      terminal={{ model: { ...initialTerminals(), access: "ready", live: true }, bodyOf: () => "", onNew: idle, onClose: idle, onSelect: idle }}
      city={{ view, snapshot: snapshotOf(view.areas[0]!.view, "pending", { declared: null, bundled: null }), onOpen: idle }}
      {...(commands === undefined ? {} : { commands: { model: commands, controller: {} as CommandsController } })}
      viewport={{ width, height: 900 }}
    />,
  );
}
const model = (commands: Commands | undefined): CommandsModel => ({ serial: 0, connected: true, arrived: new Set(), ...(commands === undefined ? {} : { commands }) });

describe("the archive cloud in the world (FR-001, AC-001)", () => {
  it("stands beside the terminal placeholder with its own name and the cabinet, and leaves the placeholder's plus and name alone", () => {
    const text = page(model(COMMANDS));
    expect(text).toContain('aria-label="Agent sessions"');
    expect(text).toContain('aria-label="Open terminal"');
    expect(text).toContain("<rect");
    // the terminal placeholder still draws its plus: two lines, and only one cloud draws them
    expect((text.match(/<line x1=/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(text.indexOf('aria-label="Agent sessions"')).toBeGreaterThan(-1);
  });

  it("is not drawn when the page has no command dispatch, and the window is closed until the cloud is pressed", () => {
    expect(page(undefined)).not.toContain('aria-label="Agent sessions"');
    expect(page(model(COMMANDS))).not.toContain("Session Management");
  });
});

// Story v3/007, Slice 2 (FR-006 to FR-008; AC-003, AC-004, AC-005): the pencil, the name and what a refusal says.
describe("the rename in the window (FR-006 to FR-008, AC-004, AC-005)", () => {
  const rename = (over: Partial<NonNullable<Parameters<typeof SessionsWindow>[0]["rename"]>> = {}) => ({ renaming: undefined, note: undefined, onRename: () => true, onClearNote: () => undefined, ...over });
  const capable = (conversations: readonly Conversation[]): Commands => withConversations(conversations, { agents: [{ ...COMMANDS.agents[0]!, canRename: true as const }] });

  it("offers a pencil only for a conversation that has ended, of an agent that declares a rename", () => {
    const markup = renderToStaticMarkup(<SessionsWindow commands={capable(MIXED)} rename={rename()} />);
    // ended by itself twice and ended forcibly once; none for the running and the reserved ones
    expect((markup.match(/aria-label="Rename /g) ?? []).length).toBe(3);
    for (const id of ["1", "2"]) expect(markup).not.toContain(`aria-label="Rename /rdd-plan · Terminal ${id}"`);
    for (const id of ["3", "4", "5"]) expect(markup).toContain(`aria-label="Rename /rdd-plan · Terminal ${id}"`);
    expect(renderToStaticMarkup(<SessionsWindow commands={withConversations(MIXED)} rename={rename()} />)).not.toContain("Rename ");
    expect(renderToStaticMarkup(<SessionsWindow commands={capable(MIXED)} />)).not.toContain("Rename ");
  });

  it("offers no pencil while a rename is waiting for its answer, and says so on its row", () => {
    const markup = renderToStaticMarkup(<SessionsWindow commands={capable(MIXED)} rename={rename({ renaming: "4" })} />);
    expect(markup).not.toContain("Rename ");
    expect(markup).toContain("Renaming…");
  });

  it("shows a given name first and the command and the terminal beside the agent, and the refusal in words under its own row", () => {
    const named = capable([{ ...conversation("4", "ended-normally"), name: "Spec: the plan" }, conversation("5", "ended-normally")]);
    const markup = renderToStaticMarkup(<SessionsWindow commands={named} rename={rename({ note: { conversation: "5", reason: "timeout" } })} />);
    expect(markup).toContain("Spec: the plan");
    expect(markup).toContain("/rdd-plan · Terminal 4");
    expect(markup).toContain("Claude Code took too long to rename it. Nothing was changed.");
    expect(renderToStaticMarkup(<SessionsWindow commands={named} rename={rename({ note: { conversation: "5", reason: "not-known" } })} />)).toContain("Whether the rename was done is not known");
    expect(renderToStaticMarkup(<SessionsWindow commands={named} rename={rename({ note: { conversation: "5", reason: "something-new" } })} />)).toContain("the reason is not known");
  });

  it("still has no archive, restore or delete control or word", () => {
    expect(renderToStaticMarkup(<SessionsWindow commands={capable(MIXED)} rename={rename({ note: { conversation: "4", reason: "failed" } })} />)).not.toMatch(/archiv|restor|delet|remov|trash/i);
  });
});
