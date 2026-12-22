import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { pastelIsometric } from "../../src/foundation/index.js";
import { WindowRegion } from "../../src/windows/frames.js";
import { World } from "../../src/world/World.js";

// Issue Q-035: the rows of the version shortcut's list declare a highlight from `--chip-hover`, which only the breadcrumbs defined, so it resolved to nothing; and in a page's own region the caption's
// and the entries' `--chip-surface` was set by nothing either. Every chip variable the world's stylesheet reads without a fallback must be set around or by the world, in both layouts.

const stylesheet = readFileSync(path.join(import.meta.dirname, "..", "..", "src", "world", "world.css"), "utf8");
const read = [...new Set([...stylesheet.matchAll(/var\((--chip-[a-z-]+)\)/g)].map((match) => match[1] as string))].sort();

const size = { width: 1280, height: 800 };
const time = { now: new Date(2026, 5, 21, 14) };
const inRegion = (scheme: "light" | "dark"): string => renderToStaticMarkup(createElement(WindowRegion, { layout: "viewport", size, scheme }, createElement(World, { size, time })));

describe("the chip variables of a world in a page's own region (Q-035)", () => {
  it("has every variable the world's stylesheet reads set by the region or by the world", () => {
    expect(read).toEqual(expect.arrayContaining(["--chip-hover", "--chip-surface"]));
    const markup = inRegion("light");
    for (const name of read) expect(markup, name).toContain(`${name}:`);
  });

  it.each(["light", "dark"] as const)("sets the hover to the skin's own hover colour, %s", (scheme) => {
    expect(inRegion(scheme)).toContain(`--chip-hover:${pastelIsometric.chrome[scheme].chipHover}`);
  });

  it("sets the surface where the caption and the entries are, without transparency", () => {
    const surface = /class="world-notes" style="--chip-surface:([^";]+)/.exec(inRegion("light"))?.[1];
    expect(surface).toBeDefined();
    expect(surface).not.toMatch(/rgba|transparent|#[0-9a-f]{8}\b/i);
  });
});

describe("the chip variables of a contained world (Q-035)", () => {
  it("has every variable the world's stylesheet reads", () => {
    const markup = renderToStaticMarkup(createElement(World, { layout: "contained", size, time }));
    for (const name of read) expect(markup, name).toContain(`${name}:`);
  });
});
