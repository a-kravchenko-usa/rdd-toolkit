import type { Commands } from "@rdd-toolkit/presentation/commands";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import type { CommandEntry } from "../../src/page/commands/entry.js";
import type { ComposerRequest } from "../../src/page/commands/composer.js";
import { PaperComposer } from "../../src/page/commands/PaperComposer.js";
import { AT_REST } from "@rdd-toolkit/presentation/commands";
import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
import { Composer } from "../../src/page/workbench/Composer.js";
import { COMMANDS, STORY, V2, bench, dispatches, fix, newStory, planStory, registerVersion, renameVersion, type Bench } from "./commands/support.js";

// Story v3.2/002, slice 7 (VC-07 in part; FR-038, FR-039; AC-035, AC-036): the composer of the Workbench. It says and offers what the letter does, for the same input; how it is sent and what
// becomes of it is the page's one controller. Enter, focus and the started terminal in both engines are checked by `tests/browser/test/workbench-sc-002.test.ts`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const nothing = (): void => undefined;
const two: Commands = { ...COMMANDS, agents: [...COMMANDS.agents, { ...COMMANDS.agents[0]!, id: "codex", displayName: "OpenAI Codex" }] };
const talked: Commands = {
  ...COMMANDS,
  conversations: [
    { id: "a", agent: "claude-code", label: "Terminal 1", started: "rdd-plan", state: "ended-normally" }, { id: "b", agent: "claude-code", label: "Terminal 2", started: "rdd-fix", state: "running", name: "My session" },
    { id: "c", agent: "claude-code", label: "Terminal 3", started: "rdd-tasks", state: "ended-forcibly" },
  ],
};
const entry = { field: { current: null }, returnFocus: { current: nothing }, facts: undefined } as unknown as CommandEntry;
const draw = ({ controller }: Bench): string =>
  renderToStaticMarkup(<Composer part={{ model: controller.model, controller }} entry={entry} rect={{ x: 700, y: 50, w: 640, h: 390 }} onRect={nothing} view={{ width: 1440, height: 900 }} theme="light" />);
const letter = ({ controller }: Bench): string =>
  renderToStaticMarkup(
    <PaperComposer
      draft={controller.model.draft!} commands={controller.model.commands} connected={controller.model.connected} doc={pastelIsometric.chrome.light.document} field={{ current: null }} onSuperstory={nothing} onPart={nothing}
      stage={{ flight: AT_REST, origin: { x: 0, y: 0 }, theme: "light", view: { width: 1440, height: 900 }, cx: 500 }} onEdit={nothing} onAgent={nothing} onModel={nothing} onModelId={nothing} onEffort={nothing} onDestination={nothing} onCancel={nothing} onSend={nothing}
    />,
  );
const opened = (request: ComposerRequest, commands: Commands = COMMANDS): Bench => {
  const b = bench({ commands });
  b.controller.open(request);
  if (b.controller.model.draft?.agent !== null) b.compose();
  return b;
};
/** Every control and every sentence, in no order: where a part stands is the presentation's. */
const parts = (markup: string): string[] => [
  ...[...markup.matchAll(/<(?:input|select|textarea|option)[^>]*>/g)].map(([tag]) => tag),
  ...[...markup.matchAll(/<(?:legend|pre|textarea|button type="button" class="paper-send"|div class="paper-(?:hint|note|reason)[^"]*")[^>]*>([\s\S]*?)<\//g)].map((match) => (match[1] ?? "").replace(/<!-- -->/g, "")),
].sort();

describe("the composer", () => {
  it("has the letter's controls and sentences for the same command, target, agents and conversations", () => {
    for (const commands of [COMMANDS, two, talked]) for (const request of [planStory, newStory, registerVersion, fix] as const) {
      const b = opened(request, commands);
      expect(parts(draw(b)), `${request.command} ${String(commands === two)}`).toEqual(parts(letter(b)));
      b.controller.edit("Some <words>");
      expect(parts(draw(b))).toEqual(parts(letter(b)));
    }
  });

  it("shows the exact command and the text together, and what runs it beside them, in a window that is named and closes as Cancel", () => {
    const markup = draw(opened(planStory, two));
    const [first, second] = markup.split("<section>").slice(1);
    expect(first).toContain('id="paper-text"');
    expect(second).toContain("Who runs it");
    // where it runs is asked once it is known which agent it is, as in the letter
    expect(second).not.toContain("Where it runs");
    expect(draw(opened(planStory)).split("<section>")[2]).toContain("Where it runs");
    expect(first).toContain("paper-preview");
    expect(markup).toContain('role="dialog" aria-label="Send /rdd-plan"');
    expect(markup).not.toContain("aria-modal");
    expect(markup).toContain('aria-label="Cancel"');
    expect(draw(opened(planStory))).toContain(STORY);
    expect(draw(opened(planStory))).toMatch(/<pre class="paper-preview"[^>]*>\/rdd-plan knowledge\/ongoing/);
  });

  it("is the compact form for a rename, with the name alone", () => {
    const markup = draw(opened(renameVersion));
    expect(markup).toContain('role="dialog" aria-label="Rename Version"');
    expect(markup).toContain('id="paper-name"');
    expect(markup).not.toMatch(/id="paper-text"|Where it runs|class="paper-preview"/);
  });

  it("says why nothing can be sent while disconnected, keeps a refusal and an unknown outcome, and is drawn only while a command is written", () => {
    const b = opened({ command: "rdd-fix", target: { kind: "version", path: V2 } });
    b.controller.edit(`${V2}\nThe title overlaps`);
    b.tick();
    b.compose();
    b.controller.dispatch();
    expect(dispatches(b)).toHaveLength(1);
    expect(draw(b)).toContain("Sending…");
    b.controller.setConnected(false);
    const lost = draw(b);
    expect(lost).toMatch(/class="paper-reason" role="alert">[^<]*not known/);
    expect(lost).toContain("The title overlaps");
    b.controller.setConnected(true);
    expect(dispatches(b), "never sent again by itself").toHaveLength(1);
    b.controller.cancel();
    expect(draw(b)).toBe("");
  });
});
