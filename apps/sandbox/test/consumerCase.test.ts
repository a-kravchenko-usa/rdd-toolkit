import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 21 (FR-055, AC-052, NFR-008): the Story's Sandbox consumer case uses only the presentation package's CONTRACT entries and synthetic data, as an external consumer
// would. The browser journeys (SC-001, SC-003 to SC-006) are `tests/browser`'s; this is the guard on what the case imports.

const here = path.dirname(fileURLToPath(import.meta.url));
const experiments = path.join(here, "..", "src", "experiments", "v2.1");
const caseFolder = path.join(experiments, "005-shared-presentation");

/** The contract entries of the package, and what else a consumer may import: React, and the case's own files. */
export const ALLOWED = ["react", "react-dom/client", "@rdd-toolkit/presentation/appearance", "@rdd-toolkit/presentation/snapshot", "@rdd-toolkit/presentation/world", "@rdd-toolkit/presentation/windows",
  "@rdd-toolkit/presentation/commands", "@rdd-toolkit/presentation/preview", "@rdd-toolkit/presentation/source"];

/** Every specifier a module imports or re-exports from, in source order. */
export const specifiersOf = (source: string): string[] =>
  [...source.matchAll(/(?:^|\n)\s*(?:import|export)\b[^;'"`]*?\bfrom\s*["']([^"']+)["']|(?:^|\n)\s*import\s*["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1] ?? m[2] ?? m[3] ?? "");

/** The reasons a module of the case may not import one of its specifiers. */
export function violations(file: string, source: string): string[] {
  const out: string[] = [];
  for (const specifier of specifiersOf(source)) {
    if (specifier.startsWith("./")) continue;
    if (specifier.startsWith("../")) {
      // the shell's type of the experiment's metadata is the one thing of the Sandbox the route needs
      if (!(path.basename(file) === "index.tsx" && specifier === "../../../shell/types.js")) out.push(`${file}: ${specifier} (a file outside the case)`);
      continue;
    }
    if (!ALLOWED.includes(specifier)) out.push(`${file}: ${specifier}`);
  }
  if (/\bfetch\(|XMLHttpRequest|WebSocket|localStorage|sessionStorage|document\.cookie|\beval\(|dangerouslySetInnerHTML/.test(source)) out.push(`${file}: a forbidden construct`);
  return out;
}

const filesOf = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true, recursive: true }).filter((entry) => entry.isFile() && /\.(tsx?|css)$/.test(entry.name)).map((entry) => path.join(entry.parentPath, entry.name));

describe("the consumer case (AC-052)", () => {
  const files = filesOf(caseFolder).filter((file) => /\.tsx?$/.test(file));

  it("is a case of its own, with its sources found", () => {
    expect(files.map((file) => path.relative(caseFolder, file)).sort()).toEqual(["consumer/ConsumerCase.tsx", "consumer/mount.tsx", "consumer/project.ts", "index.tsx"]);
  });

  it("imports React and the package's contract entries and nothing else of the Toolkit", () => {
    const found = files.flatMap((file) => violations(file, readFileSync(file, "utf8")));
    expect(found).toEqual([]);
  });

  it("uses every entry a website would reach for: world, windows, preview, source, appearance and the snapshot type", () => {
    const all = files.map((file) => specifiersOf(readFileSync(file, "utf8"))).flat();
    for (const entry of ["world", "windows", "preview", "source", "appearance", "snapshot"]) expect(all, entry).toContain(`@rdd-toolkit/presentation/${entry}`);
  });

  it("refuses what it must refuse: planted samples, one per rule", () => {
    const planted = (source: string): string[] => violations("planted.tsx", source);
    expect(planted('import { x } from "@rdd-toolkit/presentation/foundation";')).toHaveLength(1);
    expect(planted('import { x } from "@rdd-toolkit/presentation/internal/shared";')).toHaveLength(1);
    expect(planted('import { x } from "@rdd-toolkit/presentation/foundation/browser.js";')).toHaveLength(1);
    expect(planted('import { x } from "../../../../world.js";')).toHaveLength(1);
    expect(planted('import { x } from "@rdd-toolkit/core";')).toHaveLength(1);
    expect(planted('export * from "@rdd-toolkit/studio";')).toHaveLength(1);
    expect(planted('const m = await import("@rdd-toolkit/agents");')).toHaveLength(1);
    expect(planted('await fetch("/x");')).toHaveLength(1);
    expect(planted('import { World } from "@rdd-toolkit/presentation/world";\nimport { useState } from "react";')).toEqual([]);
  });

  it("does not hold the retained S1 candidates, which are a case of their own", () => {
    const all = filesOf(caseFolder).map((file) => path.basename(file));
    expect(all).not.toContain("CarouselControls.tsx");
    expect(filesOf(path.join(experiments, "005-shared-presentation-candidates")).map((file) => path.basename(file)).sort()).toEqual(["CarouselControls.tsx", "carousel.css", "containedWorld.tsx", "index.tsx", "region.tsx", "review.css"]);
  });
});
