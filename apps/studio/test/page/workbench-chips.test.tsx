import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { basePalette } from "@rdd-toolkit/presentation/appearance";
import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { ConnectionStatus, ProjectIdentity, STATUS_TEXT } from "../../src/page/components.js";
import type { ConnectionState } from "../../src/page/connection.js";
import type { LayoutProps } from "../../src/page/layout/props.js";
import { initialObservation, viewOf } from "../../src/page/observation.js";
import { mixesOf } from "../../src/page/workbench/look.js";
import { WorkbenchLayout } from "../../src/page/workbench/WorkbenchLayout.js";
import { versionWords } from "../../src/page/workbench/words.js";

// Story v3.2/002, slice 2 (FR-003, FR-009, FR-010, FR-012, FR-020, FR-045, FR-046; AC-003, AC-018, AC-041): the Workbench's top line in words, and its first picture.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const nothing = (): void => undefined;
const draw = (over: Partial<LayoutProps> = {}, state: ConnectionState = "connected", model = initialObservation()): string =>
  renderToStaticMarkup(
    <WorkbenchLayout
      now={new Date(2026, 6, 15, 12, 0, 0)}
      identity={<ProjectIdentity name="my project" root="/work/my project" />}
      connection={<ConnectionStatus state={state} />}
      observed={viewOf(model, state)}
      documents={[]}
      onCloseDocument={nothing}
      onUnpinDocument={nothing}
      terminal={undefined}
      viewport={{ width: 1440, height: 900 }}
      theme={{ theme: "dark", light: "night", choice: "auto", unremembered: 0, onChoose: nothing } as unknown as NonNullable<LayoutProps["theme"]>}
      mode={{ mode: "workbench", unremembered: 0, arrived: false, onSwitch: nothing }}
      {...over}
    />,
  );
const plain = (markup: string): string => markup.replaceAll("&#x27;", "'");
const words = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const buttons = (markup: string): string[] => [...markup.matchAll(/<button\b[^>]*>.*?<\/button>/g)].map((match) => match[0]);

describe("the top line of the Workbench", () => {
  it("names the project, its path and the switch to the world", () => {
    const markup = draw();
    expect(markup).toContain("<h1>my project</h1>");
    expect(markup).toContain('title="/work/my project"');
    expect(buttons(markup).filter((button) => words(button) === "World view")).toHaveLength(1);
  });

  it("says every state of the connection, and marks a state that may be out of date with its reason", () => {
    for (const state of ["connecting", "connected", "disconnected", "stopped", "gave-up"] as const) {
      const markup = draw({}, state);
      expect(markup, state).toContain(STATUS_TEXT[state]);
      const reason = viewOf(initialObservation(), state).possiblyOutOfDate;
      expect(markup.includes("Possibly out of date"), state).toBe(reason !== undefined);
      if (reason !== undefined) expect(markup, state).toContain(`title="${reason}"`);
    }
  });

  it("says what is known of the project's files in the words of the world", () => {
    for (const status of [{ kind: "scanning" }, { kind: "current" }, { kind: "not-current", reason: "lost" }, { kind: "unavailable", reason: "gone" }] as unknown as Array<ReturnType<typeof initialObservation>["status"]>) {
      const model = { ...initialObservation(), received: true, status };
      expect(plain(draw({}, "connected", model)), JSON.stringify(status)).toContain(viewOf(model, "connected").status);
    }
  });

  it("offers the three themes in plain words, the current one pressed", () => {
    const three = buttons(draw()).filter((button) => button.includes("theme-choice"));
    expect(three.map((button) => [words(button), /aria-pressed="(\w+)"/.exec(button)?.[1]])).toEqual([["Light", "false"], ["Dark", "false"], ["Auto", "true"]]);
    expect(draw()).toContain('role="group" aria-label="Theme"');
  });

  it("says when a view is not remembered only when it is so: nothing stands in the first picture", () => {
    expect(draw()).toContain('role="status" data-shown="false"');
  });

  it("names no thing of the world, in text or in an accessible name", () => {
    const markup = draw().replace(/World view/g, "");
    const said = [words(markup), ...[...markup.matchAll(/(?:aria-label|title)="([^"]*)"/g)].map((match) => match[1] ?? "")].join(" | ");
    expect(said).not.toMatch(/planet|city|building|cloud|kite|\btree\b|rocket|satellite|letter|\bworld\b/i);
  });

  it("draws nothing of the world, and the windows' places at once; in a small window Knowledge alone", () => {
    const markup = draw();
    expect(markup).not.toMatch(/world-layer|w-scene|world-page/);
    expect([...markup.matchAll(/aria-label="(Knowledge|Document)"/g)].map((match) => match[1])).toEqual(["Knowledge", "Document"]);
    expect(markup).toContain("Documents open from Knowledge: choose a document.");
    expect(draw({ viewport: { width: 900, height: 700 } })).not.toContain('aria-label="Document"');
  });
});

describe("the versions", () => {
  const ref = (name: string) => ({ name, path: `knowledge/ongoing/${name}` });
  it("in development, one and several, and the latest release, a tie, one that may not be the latest and one that cannot be determined", () => {
    expect(versionWords({ development: [], latest: { kind: "none" } })).toEqual([]);
    expect(versionWords({ development: [ref("v3")], latest: { kind: "known", versions: [ref("v2")], date: "2026-12-01", incomplete: false } })).toEqual([
      { versions: [ref("v3")], text: "in development", title: "Recorded as In Development" }, { versions: [ref("v2")], text: "latest release", title: "Released on 2026-12-01 (recorded)" },
    ]);
    expect(versionWords({ development: [ref("v3"), ref("v4")], latest: { kind: "known", versions: [ref("v1"), ref("v2")], date: "2026-12-01", incomplete: true } }).map(({ versions }) => versions.map(({ name }) => name))).toEqual([["v3", "v4"], ["v1", "v2"]]);
    expect(versionWords({ development: [], latest: { kind: "known", versions: [ref("v2")], date: "2026-12-01", incomplete: true } })[0]!.title).toContain("there may be a later one");
    expect(versionWords({ development: [], latest: { kind: "undetermined" } })[0]).toMatchObject({ versions: [], text: "latest release unknown" });
  });

  it("are not said while nothing is known of the project's files", () => {
    expect(draw({ city: { view: viewOf(initialObservation(), "connected"), snapshot: undefined as Snapshot | undefined, onOpen: nothing } })).not.toContain("wb-versions");
  });
});

describe("the colors", () => {
  it("are Studio's own: the three tones that no window has are mixed from two of them, and the style sheet states none", () => {
    for (const theme of ["light", "dark"] as const) {
      const own = new Set<string>([...Object.values(pastelIsometric.chrome[theme].document), ...Object.values(basePalette)].filter((value): value is string => typeof value === "string"));
      for (const [name, { first, second, share }] of Object.entries(mixesOf(theme))) {
        expect([own.has(first), own.has(second), share > 0 && share < 100], `${theme} ${name}`).toEqual([true, true, true]);
      }
    }
    const css = readFileSync(new URL("../../src/page/workbench/workbench.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@(?:media|container)[^{]*\{/g, "");
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|color-mix)\(/i);
    // every rule stands under the layout, so that none reaches the world
    for (const match of css.matchAll(/([^{}@]+)\{/g)) for (const selector of (match[1] ?? "").replace(/\([^)]*\)/g, "").split(",")) if (selector.trim() !== "") expect(selector.trim(), selector).toMatch(/^\.(workbench|wb-)/);
  });
});
