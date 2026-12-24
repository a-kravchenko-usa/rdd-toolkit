import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The two-city composition's boundaries (Story v2/008, BR-3, FR-017, NFR-1, NFR-7; Stories v2/009 to v2/011). Story v3/005, Slice 10: these guards held the composition while it
// was in Studio's page and were asserted in `apps/studio/test/boundary.test.ts`. They moved with it, re-pointed to `src/world/` (assertion change register); Studio's file keeps
// what holds Studio's page.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const worldRoot = path.join(root, "src", "world");

interface Source {
  file: string;
  name: string;
  code: string;
}

const world = (): Source[] =>
  readdirSync(worldRoot, { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => {
      const file = path.join(worldRoot, entry.name);
      const code = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      return { file: path.relative(root, file), name: entry.name, code };
    });
const named = (name: string): Source => world().find((source) => source.name === name)!;
const importsOf = (code: string): string[] => [...code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");

const city = (): Source[] => world().filter(({ name }) => name === "city.ts" || name === "CityWorld.tsx" || name === "ongoing.ts");
/** What the city modules may import: React, the composition's own view and facts, each other, the words and pure modules beside them, the foundation and the one shared table of target shapes. */
const ALLOWED: ReadonlySet<string> = new Set([
  "react", "./view.js", "./facts.js", "./city.js", "./CityWorld.js", "./ongoing.js", "../foundation/index.js", "../../../core/src/shared/targets.js", "@rdd-toolkit/agents/invocation",
  "./quickJump.js", "./ShortcutButton.js", "./shortcuts.js", "./versions.js", "./tree-words.js", "./target.js", "./control.js", "./superstory.js",
]);
const cityImportViolations = (code: string): string[] => importsOf(code).filter((module) => !ALLOWED.has(module));

const NAMES_THE_CITY = /show-runners|\[\s*["']knowledge["']\s*,\s*["']fundamental["']\s*\]|knowledge\/fundamental/;
const NAMES_ONGOING = /knowledge\/ongoing|\[\s*["']knowledge["']\s*,\s*["']ongoing["']\s*\]|ISSUES\.md|RELEASE-BLOCKERS\.md|000-migration|02b-sandbox-notes/;
const FORBIDDEN_OBJECTS = /\b(hoses?|gauges?)\b/i;
const ACTION_OBJECTS = /ghost-building|launchpad/i;
const FORBIDDEN = /\bfetch\s*\(|\bWebSocket\b|XMLHttpRequest|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\.cookie|(?:globalThis|window|document)\s*\.\s*location|\blocation\s*\.\s*(?:href|hash|assign|replace|reload)|innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|document\.write|\beval\s*\(|new\s+Function\b|<style|setAttribute\(\s*["']style|cssText|insertRule/;
/** A module of an application's controllers or infrastructure (Story v3/005, FR-004). */
const namesStudioModule = (module: string): boolean => /apps\/|controller|protocol|connection|capability-store|xterm|editor|server\//i.test(module);

describe("the two-city composition's boundaries (guard)", () => {
  it("finds the city's three modules", () => {
    expect(city().map(({ name }) => name).sort()).toEqual(["CityWorld.tsx", "city.ts", "ongoing.ts"]);
  });

  it("holds the shortcuts' modules to the city's own import rule", () => {
    const shortcuts = world().filter(({ name }) => ["quickJump.ts", "ShortcutButton.tsx", "shortcuts.ts", "versions.ts"].includes(name));
    expect(shortcuts).toHaveLength(4);
    for (const { file, code } of shortcuts) expect(cityImportViolations(code), file).toEqual([]);
  });

  it("lets where a search result leads import only types: the jump's and the foundation's", () => {
    const { code } = named("target.ts");
    expect(importsOf(code)).toEqual(["./quickJump.js", "../foundation/index.js"]);
    for (const line of code.split("\n").filter((l) => l.startsWith("import "))) expect(line).toMatch(/^import type /);
  });

  it("lets the fruit tree's words import nothing", () => {
    expect(importsOf(named("tree-words.ts").code)).toEqual([]);
  });

  it("names Ongoing's directory and reserved names in exactly one module of the composition (FR-007, AC-007; Story v3/005, AC-013)", () => {
    expect(world().filter(({ code }) => NAMES_ONGOING.test(code)).map(({ name }) => name)).toEqual(["ongoing.ts"]);
  });

  it("names the Fundamental directory and the reserved folder in exactly one module of the composition (BR-3)", () => {
    expect(world().filter(({ code }) => NAMES_THE_CITY.test(code)).map(({ name }) => name)).toEqual(["city.ts"]);
  });

  it("builds no hose or gauge, and places the action objects in Ongoing's own rules and nowhere else (BR-5, BR-9, BR-12)", () => {
    for (const { file, code } of world()) expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(FORBIDDEN_OBJECTS);
    for (const { file, code, name } of world()) if (name !== "ongoing.ts") expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(ACTION_OBJECTS);
  });

  it("imports only React, its own modules, the foundation's one entry and the shared target shapes: no connection, controller, protocol, document, terminal or server module (VC-08)", () => {
    for (const { file, code } of city()) {
      expect(cityImportViolations(code), file).toEqual([]);
      expect(code, file).not.toMatch(/["']node:|\bprocess\s*\.|import\.meta/);
    }
  });

  it("imports no controller, server, protocol, connection, capability-store, emulator or editor module, in any module of the entry (Story v3/005, FR-004, AC-004)", () => {
    for (const { file, code } of world()) expect(importsOf(code).filter(namesStudioModule), file).toEqual([]);
  });

  it("uses no storage, network, location, HTML string or inline style, sends nothing and writes nothing: its one outward call to open is the `onOpen` it is given (FR-017, NFR-1, VC-09)", () => {
    for (const { file, code } of city()) {
      expect(code, file).not.toMatch(FORBIDDEN);
      expect(code, file).not.toMatch(/\.send\s*\(|\.sendBinary\s*\(|\bFormData\b|\bBlob\b|\bnavigator\b|\bhistory\b|\bsetTimeout\b|\bsetInterval\b|requestAnimationFrame/);
    }
    expect(named("CityWorld.tsx").code).toMatch(/onOpen\(action\.path\)/);
  });

  it("applies each rule to a planted sample, so a forbidden construct would be caught", () => {
    expect(cityImportViolations('import { a } from "./connection"; import { b } from "react"; import { c } from "./documents/controller.js";')).toEqual(["./connection", "./documents/controller.js"]);
    expect(cityImportViolations('import { a } from "./view.js"; import { b } from "../foundation/index.js"; import { c } from "./facts.js";')).toEqual([]);
    expect(cityImportViolations('import { b } from "../snapshot/index.js";')).toEqual(["../snapshot/index.js"]);
    expect(namesStudioModule("../../../../apps/studio/src/page/App.js")).toBe(true);
    expect(namesStudioModule("./terminal/xterm-view.js")).toBe(true);
    expect(namesStudioModule("./city.js")).toBe(false);
    expect(NAMES_THE_CITY.test('const TOWER = "show-runners";')).toBe(true);
    expect(NAMES_ONGOING.test('const ONGOING = ["knowledge", "ongoing"] as const;')).toBe(true);
    expect(NAMES_ONGOING.test('only: "fundamental"')).toBe(false);
    expect(ACTION_OBJECTS.test('{ kind: "ghost-building" }')).toBe(true);
    expect(FORBIDDEN_OBJECTS.test("const hose = tube()")).toBe(true);
    expect(FORBIDDEN.test("localStorage.setItem(a, b)")).toBe(true);
  });
});
