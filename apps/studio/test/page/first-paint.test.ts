import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { environmentAt } from "@rdd-toolkit/presentation/appearance";
import { describe, expect, it } from "vitest";
import { firstPaintSource } from "../../first-paint.mjs";

// Story v3.1/007, slice 1 (FR-018, FR-023; AC-013, Auto): the script that sets the theme before the first picture, run as built.

const built = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "dist", "page", "assets", "first-paint.js"), "utf8");

/** Runs the built script at `now` on a root that carries `choice`, and says what it set. It gets no other object of the browser: no way to ask for the system's preference. */
function paint(choice: string | null, now: Date): { theme: string | undefined; scheme: string | undefined; read: string[] } {
  const attributes = new Map<string, string>(choice === null ? [] : [["data-theme-choice", choice]]);
  const meta = new Map<string, string>([["content", "light dark"]]);
  const read: string[] = [];
  const element = (held: Map<string, string>) => ({ getAttribute: (name: string) => held.get(name) ?? null, setAttribute: (name: string, value: string) => void held.set(name, value) });
  const document = {
    documentElement: element(attributes),
    querySelector: (selector: string) => (read.push(selector), selector === 'meta[name="color-scheme"]' ? element(meta) : null),
  };
  class FixedDate extends Date {
    constructor(...args: unknown[]) {
      super(...((args.length === 0 ? [now.getTime()] : args) as [number]));
    }
  }
  vm.runInNewContext(built, { document, Date: FixedDate });
  return { theme: attributes.get("data-theme"), scheme: meta.get("content"), read };
}

describe("the first picture's theme", () => {
  it("is, for Auto, the theme of the page's own rule at every hour of a year's days", () => {
    let dark = 0;
    for (let day = 0; day < 365; day += 5) {
      for (let hour = 0; hour < 24; hour++) {
        const now = new Date(2026, 0, 1 + day, hour, 7);
        const expected = environmentAt(now).ui === "day" ? "light" : "dark";
        const painted = paint("auto", now);
        expect(painted.theme, now.toString()).toBe(expected);
        expect(painted.scheme).toBe(expected);
        if (expected === "dark") dark++;
      }
    }
    expect(dark).toBeGreaterThan(0);
    expect(dark).toBeLessThan(73 * 24);
  });

  it("is the remembered choice for Light and Dark, by day and by night", () => {
    for (const now of [new Date(2026, 5, 21, 13), new Date(2026, 5, 21, 2)]) {
      expect(paint("light", now)).toMatchObject({ theme: "light", scheme: "light" });
      expect(paint("dark", now)).toMatchObject({ theme: "dark", scheme: "dark" });
    }
  });

  it("falls back to the clock for a missing or unknown word", () => {
    const night = new Date(2026, 5, 21, 2);
    for (const choice of [null, "system", "", "LIGHT"]) expect(paint(choice, night).theme, String(choice)).toBe("dark");
  });

  it("asks the browser for nothing but the root and the color scheme, and names no address, storage or preference", () => {
    expect(paint("auto", new Date()).read).toEqual(['meta[name="color-scheme"]']);
    expect(built).not.toMatch(/matchMedia|prefers-|localStorage|sessionStorage|document\.cookie|fetch\s*\(|XMLHttpRequest|import\s*\(|\beval\s*\(|new Function|https?:\/\//);
  });

  it("is made only from a module that runs on its own", () => {
    expect(() => firstPaintSource('import x from "y";\nexport function environmentAt() {}')).toThrow(/imports another module/);
    expect(() => firstPaintSource("export function somethingElse() {}")).toThrow(/not the shape/);
    expect(() => firstPaintSource("export default function environmentAt() {}")).toThrow(/not the shape/);
  });
});
