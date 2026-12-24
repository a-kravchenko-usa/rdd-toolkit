import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { basePalette } from "@rdd-toolkit/presentation/appearance";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 4 (AC-020, AC-023): Studio's environment and colors come from `@rdd-toolkit/presentation/appearance` and equal
// what Studio computed before they moved there (golden values captured from 5a4aeb0).
// Story v3/005, Slice 6: the cases on the foundation's modules moved with them to `packages/presentation/test/foundation/appearance.test.ts`; the cases on Studio's own
// sources and stylesheet stay here (assertion change register: the file is split; the union of what both assert is unchanged).

const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const fixtures = path.resolve(studio, "..", "..", "packages", "presentation", "test", "fixtures", "golden");
const goldenPalette = JSON.parse(readFileSync(path.join(fixtures, "golden-palette.json"), "utf8")) as { statusDeclarationsInSourceOrder: string[] };

describe("Studio's time of day and season", () => {
  it("have no second implementation in Studio: the rules' constants appear in none of the consuming sources", () => {
    for (const file of ["App.tsx", "WorldLayout.tsx"]) {
      const code = readFileSync(path.join(studio, "src", "page", file), "utf8");
      expect(code, file).not.toMatch(/23\.44|Math\.acos|0\.28\b|0\.45\b|TURN_DAYS|SEASON_AT_MONTH|daylight\s*>=\s*0\.5|daylightAt\(now\)/);
    }
  });
});

describe("Studio's colors", () => {
  it("hold the status variables of studio.css equal to the base palette, in every place they are declared", () => {
    const declared = [...readFileSync(path.join(studio, "src", "page", "studio.css"), "utf8").matchAll(/(--(?:ok|warn|stopped)): (#[0-9a-f]{6})/g)].map((match) => `${match[1] ?? ""}: ${match[2] ?? ""}`);
    const of = (theme: "light" | "dark"): string[] => (["ok", "warn", "stopped"] as const).map((name) => `--${name}: ${basePalette[`status-${name}-${theme}`]}`);
    // The golden records the stylesheet as it was, with a `system` block that repeated dark's three; Story v3.1/007 removed that block and nothing else.
    expect(declared).toEqual(goldenPalette.statusDeclarationsInSourceOrder.slice(0, 6));
    expect(declared).toEqual([...of("light"), ...of("dark")]);
  });
});
