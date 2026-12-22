import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Preview, renderModel, type LinkView } from "../../src/preview/index.js";

// Story v2.4/005, UT-2 (FR-013; AC-019): a consumer of the shared Preview that supplies no images gets exactly what it got before Story v2.4/005. The file
// `recorded.json` holds the model and the static markup that the unchanged code produced for Markdown images, HTML images, comments and wrappers. It was
// recorded once, before the package changed, and is not regenerated: a difference here is a change of behavior for existing consumers.

const here = path.dirname(fileURLToPath(import.meta.url));
const recorded = JSON.parse(readFileSync(path.join(here, "..", "fixtures", "preview-compat", "recorded.json"), "utf8")) as ReadonlyArray<{ name: string; source: string; model: string; markup: string }>;

const linkView = (target: string): LinkView => (target.startsWith("https://") ? { kind: "external", href: target } : { kind: "unchecked" });
const serialized = (model: unknown): string => JSON.stringify(model, (_key, value: unknown) => (value === undefined ? "(undefined)" : value));

describe("the Preview without images is unchanged (FR-013, AC-019)", () => {
  it("has a recorded case for each kind of content the Story touches", () => {
    expect(recorded.length).toBeGreaterThanOrEqual(13);
  });

  it.each(recorded)("gives the recorded model and markup: $name", ({ source, model, markup }) => {
    const now = renderModel(source);
    expect(serialized(now)).toBe(model);
    expect(renderToStaticMarkup(createElement(Preview, { model: now, linkView }))).toBe(markup);
  });
});
