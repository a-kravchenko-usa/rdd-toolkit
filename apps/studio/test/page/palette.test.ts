import { describe, expect, it } from "vitest";
import { DARK, LIGHT, contrast, luminance, paletteFor } from "../../src/page/terminal/palette";

// Story v2/004, slice 7 (NFR-6, AC-028): the contrast of the two fixed palettes. Thresholds fixed by the plan: 4.5 to 1 for the default foreground on the
// background, 3 to 1 for each of the 16 standard colors against it.

describe("the palettes", () => {
  it("measure contrast as WCAG does", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBeCloseTo(1, 5);
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 3);
    expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  for (const [name, palette] of [["light", LIGHT], ["dark", DARK]] as const) {
    it(`give the ${name} default foreground at least 4.5 to 1 on its background, and each of the 16 standard colors at least 3 to 1`, () => {
      expect(contrast(palette.foreground, palette.background)).toBeGreaterThanOrEqual(4.5);
      expect(palette.ansi).toHaveLength(16);
      palette.ansi.forEach((color, index) => expect(contrast(color, palette.background), `${name} color ${String(index)} ${color}`).toBeGreaterThanOrEqual(3));
      expect(contrast(palette.cursor, palette.background)).toBeGreaterThanOrEqual(3);
    });
  }

  it("follow the system preference", () => {
    expect(paletteFor(false)).toBe(LIGHT);
    expect(paletteFor(true)).toBe(DARK);
  });
});
