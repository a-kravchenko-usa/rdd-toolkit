import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Builds a throwaway page around a module of test code, so that a browser check can exercise an entry of the presentation package as
// a consumer would, before and independently of any application that uses it. The result is plain files for `serveDirectory`: one
// HTML file with no inline code, one script and, when the code imports styles, one stylesheet. The bundler is the one Studio's page
// is built with, resolved through Studio's manifest.

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

interface ViteModule {
  build(config: Record<string, unknown>): Promise<unknown>;
}

export interface FixturePage {
  /** The directory to serve. */
  readonly directory: string;
  remove(): void;
}

/**
 * `script` is an ES module. It may import the presentation package's entries by name and finds an empty `<main id="fixture">` to draw in.
 * `within` is the directory the page is built in, whose `node_modules` its bare specifiers resolve from: by default this workspace, so that
 * they resolve as they do for its own code; a consumer directory with an installed artifact for a check of that artifact (Story v3/005, BC-12).
 * `plugins` are the bundler's: those of Studio's page, for a check of one of its own modules (Story v3.2/002).
 */
export async function buildFixturePage(script: string, options: { within?: string; plugins?: readonly unknown[] } = {}): Promise<FixturePage> {
  const base = mkdtempSync(path.join(options.within ?? workspace, ".fixture-"));
  const remove = (): void => rmSync(base, { recursive: true, force: true });
  try {
    writeFileSync(path.join(base, "main.js"), script);
    writeFileSync(path.join(base, "index.html"), '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Fixture</title></head><body><main id="fixture"></main><script type="module" src="./main.js"></script></body></html>\n');
    const fromStudio = createRequire(path.resolve(workspace, "..", "..", "apps", "studio", "package.json"));
    const vite = (await import(pathToFileURL(fromStudio.resolve("vite")).href)) as ViteModule;
    const before = process.env["NODE_ENV"];
    process.env["NODE_ENV"] = "production";
    try {
      await vite.build({
        configFile: false,
        root: base,
        base: "/",
        mode: "production",
        logLevel: "silent",
        plugins: [...(options.plugins ?? [])],
        define: { "process.env.NODE_ENV": '"production"' },
        build: { outDir: path.join(base, "dist"), emptyOutDir: true, target: "es2022", cssCodeSplit: false, assetsInlineLimit: 0, modulePreload: { polyfill: false }, sourcemap: false },
      });
    } finally {
      if (before === undefined) delete process.env["NODE_ENV"];
      else process.env["NODE_ENV"] = before;
    }
    return { directory: path.join(base, "dist"), remove };
  } catch (error) {
    remove();
    throw error;
  }
}
