// Every adjustable value of the laboratory, and the four starting directions. A number becomes the custom property `--md-<key>`;
// a choice becomes the attribute `data-md-<key>` on the root of the candidate pane. candidate.css reads nothing else.

type Num = { kind: "number"; key: string; label: string; min: number; max: number; step: number; unit: string; contrast?: "outline" | "muted" };
type Choice = { kind: "choice"; key: string; label: string; options: ReadonlyArray<readonly [value: string, label: string]> };
export type Param = Num | Choice;
export type Value = number | string;
export type Config = Record<string, Value>;

const num = (key: string, label: string, min: number, max: number, step: number, unit: string, contrast?: Num["contrast"]): Num => ({ kind: "number", key, label, min, max, step, unit, ...(contrast ? { contrast } : {}) });
const choice = (key: string, label: string, options: Choice["options"]): Choice => ({ kind: "choice", key, label, options });

export const UNLIMITED = 125;

export const GROUPS: ReadonlyArray<{ title: string; params: readonly Param[] }> = [
  { title: "Density and spacing", params: [
    num("line-height", "Line height", 1.3, 1.9, 0.05, ""),
    num("item-gap", "Space between list items", 0, 0.75, 0.05, "em"),
    num("block-gap", "Space between paragraphs and blocks", 0.4, 1.5, 0.05, "em"),
    num("section-gap", "Space above a heading", 0.8, 3, 0.1, "em"),
  ] },
  { title: "Typography", params: [
    num("font-size", "Body font size", 13, 19, 0.5, "px"),
    choice("body-font", "Body typeface", [["system", "System sans"], ["rounded", "Studio rounded"], ["serif", "Serif"]]),
    choice("heading-font", "Heading typeface", [["same", "Same as body"], ["rounded", "Studio rounded"]]),
  ] },
  { title: "Lists and nesting", params: [
    num("indent", "Indent per level", 1, 2.5, 0.05, "em"),
    choice("bullet", "Bullet", [["disc", "Disc"], ["dot", "Soft dot"], ["dash", "Dash"]]),
    choice("bullet-levels", "Bullets on deeper levels", [["same", "Same"], ["vary", "Different"]]),
    choice("guide", "Nesting guide", [["none", "None"], ["hairline", "Hairline"], ["rail", "Soft rail"], ["tint", "Tinted block"]]),
    choice("guide-scope", "Guide applies to", [["all", "All nested lists"], ["tasks", "Only under task items"]]),
    num("guide-strength", "Guide strength", 0, 100, 5, "%"),
    choice("parent", "An item that has children", [["none", "No emphasis"], ["semibold", "Semibold"], ["semibold-space", "Semibold, space above"], ["separator", "Semibold, separator"]]),
  ] },
  { title: "Checkboxes", params: [
    choice("check-shape", "Shape", [["native", "Native"], ["square", "Square"], ["rounded", "Rounded square"], ["circle", "Circle"]]),
    num("check-size", "Size", 12, 20, 1, "px"),
    choice("check-fill", "Checked fill", [["accent", "Studio accent"], ["sage", "Sage green"], ["text", "Text color"], ["outline", "Outline only"]]),
    num("outline-strength", "Unchecked outline strength", 20, 100, 5, "%", "outline"),
  ] },
  { title: "Completed tasks", params: [
    choice("done", "Text of a completed task", [["unchanged", "Unchanged"], ["muted", "Muted"], ["strike", "Struck through"], ["muted-strike", "Muted and struck through"]]),
    num("mute", "Muting strength", 0, 60, 5, "%", "muted"),
    choice("done-scope", "Applies to", [["line", "The task's own line"], ["children", "Its children too"]]),
  ] },
  { title: "Headings", params: [
    num("heading-scale", "Scale between levels", 1.05, 1.35, 0.01, ""),
    num("heading-weight", "Weight", 500, 800, 50, ""),
    choice("heading-rule", "Rule under headings", [["none", "None"], ["h1", "Under H1"], ["h1h2", "Under H1 and H2"]]),
    choice("heading-color", "Color", [["text", "Text color"], ["indigo", "Studio indigo"], ["accent", "Studio accent"]]),
  ] },
  { title: "Line length", params: [
    num("measure", "Text measure (approx. characters)", 55, UNLIMITED, 5, ""),
    choice("wide", "Tables and code", [["held", "Held to the measure"], ["free", "May use the full width"]]),
    choice("position", "Position in a wide window", [["left", "Left"], ["center", "Centered"]]),
  ] },
  { title: "Links, code, tables", params: [
    choice("link-label", "Link outcome words", [["today", "As today"], ["quiet", "Smaller and muted"], ["pill", "Small pill"]]),
    choice("inline-code", "Inline code", [["plain", "Plain"], ["tinted", "Tinted"], ["bordered", "Tinted with border"]]),
    choice("code-block", "Code blocks", [["tinted", "Tinted"], ["bordered", "Bordered"], ["both", "Tinted with border"]]),
    choice("table", "Tables", [["grid", "Full grid"], ["rows", "Horizontal rules"], ["zebra", "Zebra rows"]]),
    num("cell-pad", "Table cell padding", 0.15, 0.75, 0.05, "em"),
    choice("quote", "Blockquote", [["bar", "Bar"], ["tint", "Tinted"], ["bar-tint", "Bar and tint"]]),
  ] },
];

export const PARAMS: readonly Param[] = GROUPS.flatMap((group) => group.params);

export const PRESETS: ReadonlyArray<{ name: string; config: Config }> = [
  { name: "GitHub", config: {
    "line-height": 1.5, "item-gap": 0.25, "block-gap": 1, "section-gap": 1.5,
    "font-size": 16, "body-font": "system", "heading-font": "same",
    indent: 2, bullet: "disc", "bullet-levels": "vary", guide: "none", "guide-scope": "all", "guide-strength": 25, parent: "none",
    "check-shape": "native", "check-size": 14, "check-fill": "accent", "outline-strength": 60,
    done: "unchanged", mute: 25, "done-scope": "line",
    "heading-scale": 1.22, "heading-weight": 600, "heading-rule": "h1h2", "heading-color": "text",
    measure: UNLIMITED, wide: "free", position: "left",
    "link-label": "today", "inline-code": "tinted", "code-block": "tinted", table: "zebra", "cell-pad": 0.4, quote: "bar",
  } },
  { name: "VS Code", config: {
    "line-height": 1.55, "item-gap": 0.1, "block-gap": 0.7, "section-gap": 1.5,
    "font-size": 14, "body-font": "system", "heading-font": "same",
    indent: 1.8, bullet: "disc", "bullet-levels": "vary", guide: "none", "guide-scope": "all", "guide-strength": 25, parent: "none",
    "check-shape": "square", "check-size": 14, "check-fill": "text", "outline-strength": 65,
    done: "unchanged", mute: 25, "done-scope": "line",
    "heading-scale": 1.2, "heading-weight": 600, "heading-rule": "h1h2", "heading-color": "text",
    measure: UNLIMITED, wide: "free", position: "left",
    "link-label": "quiet", "inline-code": "plain", "code-block": "bordered", table: "rows", "cell-pad": 0.35, quote: "bar-tint",
  } },
  { name: "Notion", config: {
    "line-height": 1.65, "item-gap": 0.4, "block-gap": 0.9, "section-gap": 2,
    "font-size": 16, "body-font": "system", "heading-font": "same",
    indent: 1.7, bullet: "dot", "bullet-levels": "vary", guide: "none", "guide-scope": "all", "guide-strength": 25, parent: "semibold",
    "check-shape": "rounded", "check-size": 17, "check-fill": "accent", "outline-strength": 60,
    done: "muted-strike", mute: 25, "done-scope": "line",
    "heading-scale": 1.19, "heading-weight": 650, "heading-rule": "none", "heading-color": "text",
    measure: 90, wide: "held", position: "center",
    "link-label": "quiet", "inline-code": "tinted", "code-block": "tinted", table: "grid", "cell-pad": 0.45, quote: "bar",
  } },
  { name: "Studio", config: {
    "line-height": 1.6, "item-gap": 0.3, "block-gap": 0.85, "section-gap": 1.9,
    "font-size": 15, "body-font": "system", "heading-font": "rounded",
    indent: 1.7, bullet: "dot", "bullet-levels": "vary", guide: "rail", "guide-scope": "tasks", "guide-strength": 25, parent: "semibold-space",
    "check-shape": "rounded", "check-size": 16, "check-fill": "sage", "outline-strength": 60,
    done: "muted", mute: 20, "done-scope": "line",
    "heading-scale": 1.17, "heading-weight": 700, "heading-rule": "h1", "heading-color": "indigo",
    measure: 95, wide: "free", position: "left",
    "link-label": "pill", "inline-code": "tinted", "code-block": "both", table: "rows", "cell-pad": 0.4, quote: "bar-tint",
  } },
];

/** A complete, valid configuration out of anything (a stored value, an imported file). Unknown keys are dropped; a missing or invalid value takes `fallback`'s. */
export function sanitize(input: unknown, fallback: Config): Config {
  const from = typeof input === "object" && input !== null ? (input as Record<string, unknown>) : {};
  const out: Config = {};
  for (const param of PARAMS) {
    const value = from[param.key];
    if (param.kind === "number") out[param.key] = typeof value === "number" && Number.isFinite(value) ? Math.min(param.max, Math.max(param.min, value)) : fallback[param.key]!;
    else out[param.key] = typeof value === "string" && param.options.some(([option]) => option === value) ? value : fallback[param.key]!;
  }
  return out;
}

export function applyConfig(root: HTMLElement, config: Config): void {
  for (const param of PARAMS) {
    const value = config[param.key]!;
    if (param.kind === "choice") root.setAttribute(`data-md-${param.key}`, String(value));
    else if (param.key === "measure") root.style.setProperty("--md-measure", value === UNLIMITED ? "none" : `${String(Number(value) * 0.5 * Number(config["font-size"]))}px`);
    else if (param.key === "section-gap") root.style.setProperty("--md-section-gap", String(value));
    else root.style.setProperty(`--md-${param.key}`, `${String(value)}${param.unit}`);
  }
  root.style.setProperty("--md-font-size-unit", `${String(config["font-size"])}px`);
}
