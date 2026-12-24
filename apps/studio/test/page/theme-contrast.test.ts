import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pastelIsometric } from "@rdd-toolkit/presentation/foundation";
import { describe, expect, it } from "vitest";

// Story v3.1/007, slice 2 (T-5; NFR-3; AC-020): the pill's words against what is behind them, in both themes (the chips' colours do not depend on the season), and no rule of the
// page follows the operating system's preference.

type Rgb = [number, number, number];

function parse(colour: string): { rgb: Rgb; alpha: number } {
  const hex = /^#([0-9a-f]{6})$/i.exec(colour)?.[1];
  if (hex !== undefined) return { rgb: [0, 2, 4].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as Rgb, alpha: 1 };
  const parts = /^rgba?\(([^)]*)\)$/.exec(colour)?.[1]?.split(",").map(Number);
  if (parts === undefined || parts.length < 3) throw new Error(`unreadable colour ${colour}`);
  return { rgb: parts.slice(0, 3) as Rgb, alpha: parts[3] ?? 1 };
}
const over = (colour: string, backdrop: Rgb): Rgb => {
  const { rgb, alpha } = parse(colour);
  return rgb.map((channel, i) => channel * alpha + (backdrop[i] as number) * (1 - alpha)) as Rgb;
};
const luminance = (rgb: Rgb): number => rgb.map((c) => c / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((sum, c, i) => sum + c * ([0.2126, 0.7152, 0.0722][i] as number), 0);
const contrast = (a: Rgb, b: Rgb): number => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
};

describe.each(["light", "dark"] as const)("the pill's words in %s", (theme) => {
  const chrome = pastelIsometric.chrome[theme];
  it("are at least 4.5 to 1 folded, over the worst thing behind it, open, and on the marked choice", () => {
    for (const backdrop of [[0, 0, 0], [255, 255, 255]] as Rgb[]) {
      const pill = over(chrome.chipBackground, backdrop);
      expect(contrast(over(chrome.chipText, pill), pill), "folded").toBeGreaterThanOrEqual(4.5);
      const panel = over(chrome.document.frameBackground, backdrop);
      expect(contrast(over(chrome.chipText, panel), panel), "open").toBeGreaterThanOrEqual(4.5);
      const current = over(chrome.currentBackground, panel);
      expect(contrast(over(chrome.currentText, current), current), "marked").toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("the page's styles", () => {
  it("follow no preference of the operating system for light or dark, and hold no third theme", () => {
    const css = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "page", "studio.css"), "utf8");
    expect(css).not.toMatch(/prefers-color-scheme|data-theme="system"|light dark/);
  });
});
