import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// The visual foundation's boundaries (Story v2/007, plan §7.3 VC-01, VC-05, VC-07; Story v2/008 VC-08 and VC-09; Story v2/009 BR-3, BR-5, BR-12).
// Story v3/005, Slice 6: these guards held the foundation while it was `apps/studio/src/page/world/` and were asserted in `apps/studio/test/boundary.test.ts`. They moved
// with it, re-pointed to `src/foundation/` (assertion change register). The Studio page's own guards stay in Studio's file; the union of both is what was asserted before.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const foundationRoot = path.join(root, "src", "foundation");

interface Source {
  file: string;
  name: string;
  code: string;
}

/** The foundation's sources, comments removed, as Studio's guard read them. */
function foundation(): Source[] {
  return readdirSync(foundationRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.tsx?$/.test(entry.name))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      const raw = readFileSync(file, "utf8");
      const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
      return { file: path.relative(root, file), name: entry.name, code };
    });
}

const importsOf = (code: string): string[] => [...code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");

/** What the foundation may import: React and its own files (the appearance modules are reached by a relative path: see `escapesFoundation`). */
const foundationImportViolations = (code: string): string[] => importsOf(code).filter((module) => !(module === "react" || module === "react-dom" || module.startsWith("./") || module.startsWith("../")));
/** The reserved RDD names and path patterns the foundation must not contain (it draws what it is given and recognizes nothing). */
const RESERVED_NAMES = /ISSUES\.md|RELEASE-BLOCKERS\.md|\b0\d[a-z]?-[a-z-]+\.md|implementation-log|sandbox-notes|"stories"|"fixes"|show-runners|@ongoing|@action|@sign|\^v\\d/;
/** What the foundation must not use: files, processes, network, storage, location, timers outside the animator, an HTML string, an inline style. */
const FOUNDATION_FORBIDDEN = /\bfetch\s*\(|\bWebSocket\b|XMLHttpRequest|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\.cookie|(?:globalThis|window|document)\s*\.\s*location|\blocation\s*\.\s*(?:href|hash|assign|replace|reload)|innerHTML|outerHTML|insertAdjacentHTML|dangerouslySetInnerHTML|document\.write|\beval\s*\(|new\s+Function\b|<style|setAttribute\(\s*["']style|cssText|insertRule/;
const SCHEDULING = /\b(requestAnimationFrame|setTimeout|setInterval)\b/;
/**
 * The modules outside the foundation it may import: the season, daylight and twilight rules and the base palette, which Studio's look draws from (Story v3/005, Slice 4;
 * plan §1.2). They were `@rdd-toolkit/presentation/appearance`, the named exception of Studio's guard, while the foundation was in Studio.
 */
const APPEARANCE_RULES = [path.join(root, "src", "appearance", "environment.ts"), path.join(root, "src", "appearance", "palette.ts")];
/** True when a relative import, resolved against the importing file's directory, lands outside `src/foundation/` and is not one of the appearance rules. */
const escapesFoundation = (fileDir: string, module: string): boolean => {
  if (!module.startsWith(".")) return false;
  const target = path.resolve(fileDir, module);
  if (APPEARANCE_RULES.includes(target.replace(/\.js$/, ".ts"))) return false;
  return path.relative(foundationRoot, target).startsWith("..");
};

// Story v2/008 and v2/009: what the city's guards required of the foundation's files.
const NAMES_ONGOING_IN_FOUNDATION = /knowledge\/ongoing|ISSUES\.md|RELEASE-BLOCKERS\.md|000-migration|\[\s*["']knowledge["']\s*,\s*["']ongoing["']\s*\]/;
const NAMES_THE_CITY_IN_FOUNDATION = /knowledge\/fundamental|\bTOWER\b|["']knowledge["']\s*,\s*["']fundamental["']/;
const FORBIDDEN_OBJECTS = /\b(hoses?|gauges?)\b/i;

describe("the foundation's files (Studio's page guard, Story v2/002 to v2/011; moved by Story v3/005)", () => {
  it("are the foundation's modules: the names Studio's page list held for `world/`, and the region (Story v3/005)", () => {
    // The 79 names that left Studio's page list in Story v3/005, Slice 6, `Region.tsx`, added in that slice, and `browser.ts`, the entry's browser
    // module, added in Slice 9 (F8-1), `placement.ts`, added in Slice 12, `wayBack.ts`, added in Slice 16, and `arrange.ts`, `ArrangeControl.tsx` and `context.ts`, added in Slice 17 (assertion change register); `readmeScroll.tsx`, added by Story v3/008 (assertion change: one more foundation module); `superstory.tsx`, `unknownHub.tsx`, `pausedBanner.tsx` and `superstoryHub.tsx`, added by Story v3.1/005; `superstoryRecords.ts`, moved here from `world/` by Q-083, so that `./commands` may import it (assertion change).
    expect(foundation().map(({ name }) => name).sort()).toEqual(["ArrangeControl.tsx", "BackRoad.tsx", "Breadcrumbs.tsx", "Cloud.tsx", "FloatingWindow.tsx", "Region.tsx", "Scene.tsx", "SeasonSwitch.tsx", "TitleBar.tsx", "WorldBoundary.tsx", "actions.tsx", "animator.ts", "arrange.ts", "billboard.tsx", "blueprint.tsx", "box.ts", "browser.ts", "building.tsx", "cargo.tsx", "catalog.tsx", "celestial.tsx", "chromeTokens.ts", "cloudShape.ts", "context.ts", "corner.ts", "defaults.ts", "documents.tsx", "easel.tsx", "env.tsx", "environment.tsx", "extras.ts", "factory.tsx", "fruitTree.tsx", "geometry.ts", "ground.ts", "headquarters.tsx", "hubPermit.tsx", "index.ts", "index.ts", "keys.tsx", "kit.tsx", "label.tsx", "labels.ts", "lights.ts", "materials.ts", "mix.ts", "padRocket.tsx", "palette.ts", "paper.tsx", "pausedBanner.tsx", "placement.ts", "planetTexture.tsx", "pose.ts", "readmeScroll.tsx", "records.tsx", "releaseSequence.tsx", "releaseTab.tsx", "resultIcons.tsx", "rocket.tsx", "searchKite.tsx", "season.ts", "sign.tsx", "site.tsx", "skin.ts", "sky.ts", "sky.tsx", "skySatellite.tsx", "slimCloudShape.ts", "squareSail.tsx", "states.ts", "storyBoard.tsx", "storyCard.tsx", "superstory.tsx", "superstoryHub.tsx", "superstoryRecords.ts", "terrain.tsx", "text.ts", "tokens.ts", "tower.tsx", "track.ts", "transition.ts", "unknownHub.tsx", "useClock.ts", "useCloud.ts", "useLiveChanges.ts", "useNavigation.ts", "useOrientation.ts", "useReleaseSequence.ts", "useResolvedTheme.ts", "useSeason.ts", "wayBack.ts", "window.ts", "workshop.tsx"]);
  });

  it("hold what Studio's page holds: no service worker, dynamic code, absolute URL, browser storage, HTML string, server or Sandbox import", () => {
    for (const { file, code } of foundation()) {
      expect(code, file).not.toMatch(/serviceWorker/);
      expect(code, file).not.toMatch(/\beval\s*\(|\bnew\s+Function\b/);
      expect(code, file).not.toMatch(/https?:\/\/|["'`]\/\/[a-z]/i);
      expect(code, file).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
      expect(code, file).not.toMatch(/dangerouslySetInnerHTML|innerHTML/);
      for (const module of importsOf(code)) expect(module, file).not.toMatch(/sandbox|\.\.\/server|\/server\//i);
    }
  });

  it("write no inline style element or markup-text style (VC-05, FR-022)", () => {
    for (const { file, code } of foundation()) expect(code, file).not.toMatch(/<style|setAttribute\(\s*["']style|cssText|insertRule/);
  });
});

describe("Studio page world boundary (guard, Story v2/007)", () => {
  it("finds the foundation's sources", () => {
    expect(foundation().map(({ name }) => name)).toEqual(expect.arrayContaining(["index.ts", "catalog.tsx", "useNavigation.ts", "animator.ts", "Scene.tsx", "Cloud.tsx", "geometry.ts"]));
  });

  it("imports only React and its own files, and reads no project, server, storage, network or location (VC-01, FR-003)", () => {
    for (const { file, code } of foundation()) {
      expect(foundationImportViolations(code), file).toEqual([]);
      for (const module of importsOf(code)) {
        expect(module, `${file} imports ${module}`).not.toMatch(/sandbox|\/server\/|documents\/|terminal\//i);
        expect(escapesFoundation(path.dirname(path.join(root, file)), module), `${file} imports ${module}, which resolves outside the foundation`).toBe(false);
      }
      expect(code, file).not.toMatch(FOUNDATION_FORBIDDEN);
      expect(code, file).not.toMatch(/node:|process\.|import\.meta/);
    }
  });

  it("contains no reserved RDD name or path pattern: the consumer recognizes entries, the foundation draws what it is given (VC-01, BR-4)", () => {
    for (const { file, code } of foundation()) expect(code, file).not.toMatch(RESERVED_NAMES);
  });

  it("calls requestAnimationFrame, setTimeout and setInterval only in the one scheduler (VC-07, plan PI-1)", () => {
    for (const { file, code, name } of foundation()) {
      if (name === "animator.ts") continue;
      expect(code, file).not.toMatch(SCHEDULING);
    }
    const animator = foundation().find(({ name }) => name === "animator.ts")?.code ?? "";
    expect(animator).toMatch(SCHEDULING);
  });

  it("applies each rule to a planted sample, so a forbidden construct would be caught (plan PI-3)", () => {
    expect(foundationImportViolations('import { x } from "../server/channel.js"; import fs from "node:fs";')).toEqual(["node:fs"]);
    expect(foundationImportViolations('import { createElement } from "react"; import { a } from "./kit.js";')).toEqual([]);
    // Story v3/005: the package's own name is no longer an exception; the appearance rules are reached by their path
    expect(foundationImportViolations('import { environmentAt } from "@rdd-toolkit/presentation/appearance";')).toEqual(["@rdd-toolkit/presentation/appearance"]);
    const cloudDir = path.join(foundationRoot, "chrome", "cloud");
    expect(escapesFoundation(cloudDir, "../../look/skin.js")).toBe(false); // between the foundation's own folders
    expect(escapesFoundation(cloudDir, "./cloudShape.js")).toBe(false);
    expect(escapesFoundation(cloudDir, "../../../terminal/xterm-view.js")).toBe(true); // out of the foundation
    expect(escapesFoundation(cloudDir, "../../../../server/run.js")).toBe(true);
    expect(escapesFoundation(cloudDir, "react")).toBe(false);
    const lookDir = path.join(foundationRoot, "look");
    expect(escapesFoundation(lookDir, "../../appearance/environment.js")).toBe(false); // the appearance rules, by their path
    expect(escapesFoundation(lookDir, "../../appearance/reference-values.js")).toBe(true); // any other module of another entry
    expect(escapesFoundation(lookDir, "../../internal/shared.js")).toBe(true);
    expect(RESERVED_NAMES.test('const name = "ISSUES.md";')).toBe(true);
    expect(RESERVED_NAMES.test('const doc = "01-spec.md";')).toBe(true);
    expect(RESERVED_NAMES.test('const kind = "construction-site";')).toBe(false);
    for (const sample of ["fetch('/x')", "new WebSocket(a)", "localStorage.x", "el.innerHTML = a", "<style>{css}</style>", "el.setAttribute('style', a)", "sheet.insertRule(a)", "location.hash", "globalThis.location"]) expect(FOUNDATION_FORBIDDEN.test(sample), sample).toBe(true);
    expect(FOUNDATION_FORBIDDEN.test('aria-current={current ? "location" : undefined}')).toBe(false); // the word as a label is not the browser's location
    expect(SCHEDULING.test("window.setTimeout(f, 1)")).toBe(true);
  });
});

describe("Studio page city boundary (guard, Story v2/008, BR-3, FR-017, NFR-1, NFR-7): what it requires of the foundation", () => {
  it("names Ongoing's directory and reserved names in no file of the foundation (Story v2/009, FR-007, AC-007)", () => {
    for (const { file, code } of foundation()) expect(code, file).not.toMatch(NAMES_ONGOING_IN_FOUNDATION);
  });

  it("builds no hose or gauge in the foundation (Story v2/009, BR-5, BR-12, AC-028)", () => {
    for (const { file, code } of foundation()) expect(code.replace(/\/\/.*$/gm, ""), file).not.toMatch(FORBIDDEN_OBJECTS);
  });

  it("names the Fundamental directory and the reserved folder in no file of the foundation (BR-3)", () => {
    for (const { file, code } of foundation()) expect(code, file).not.toMatch(NAMES_THE_CITY_IN_FOUNDATION);
  });

  it("applies each rule to a planted sample", () => {
    expect(NAMES_ONGOING_IN_FOUNDATION.test('if (name === "ISSUES.md") return 1;')).toBe(true);
    expect(NAMES_THE_CITY_IN_FOUNDATION.test('const TOWER = "x";')).toBe(true);
    expect(FORBIDDEN_OBJECTS.test("const hose = tube()")).toBe(true);
    expect(FORBIDDEN_OBJECTS.test('{ kind: "factory" }')).toBe(false);
  });
});
