// Story v2/004, plan PD-12 (NFR-6, AC-028): the two fixed palettes of the terminal, light and dark, which follow the system preference. There is no
// setting. A test enforces the contrast of the default foreground on the background and of each of the 16 standard colors against it.

export interface Palette {
  readonly foreground: string;
  readonly background: string;
  readonly cursor: string;
  readonly selection: string;
  /** The 16 standard colors: black, red, green, yellow, blue, magenta, cyan, white, then the bright ones. */
  readonly ansi: readonly string[];
}

export const LIGHT: Palette = {
  foreground: "#1b1b1f",
  background: "#ffffff",
  cursor: "#1b1b1f",
  selection: "#b4d5fe",
  ansi: ["#1b1b1f", "#b3261e", "#0b6b2c", "#7a5200", "#1a56c4", "#8a2f9a", "#006777", "#6e6e78", "#4a4a52", "#c7332b", "#0f7a34", "#8a5d00", "#1f5fd6", "#9a38ab", "#007384", "#5c5c66"],
};

export const DARK: Palette = {
  foreground: "#f2f2f5",
  background: "#16161a",
  cursor: "#f2f2f5",
  selection: "#3a4d73",
  ansi: ["#8a8a96", "#ff8f8f", "#62d68a", "#e8b64c", "#7aa7ff", "#d99aff", "#5fd3e6", "#d6d6dc", "#a8a8b4", "#ffa5a5", "#7ee6a0", "#f2c96b", "#95b9ff", "#e6b3ff", "#7fe0f0", "#ffffff"],
};

function channel(value: number): number {
  const scaled = value / 255;
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
}

/** The WCAG relative luminance of `#rrggbb`. */
export function luminance(color: string): number {
  const value = Number.parseInt(color.slice(1), 16);
  return 0.2126 * channel((value >> 16) & 0xff) + 0.7152 * channel((value >> 8) & 0xff) + 0.0722 * channel(value & 0xff);
}

/** The WCAG contrast ratio of two `#rrggbb` colors. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** The palette for the system preference. */
export const paletteFor = (prefersDark: boolean): Palette => (prefersDark ? DARK : LIGHT);
