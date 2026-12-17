import path from "node:path";
import { build } from "vite";
import type { Plugin } from "vite";
import { ToolFailure } from "./errors.js";

/** The built page: package-relative path to bytes, and the third-party packages found inside the bundle. */
export interface BuiltPage {
  readonly files: ReadonlyMap<string, Buffer>;
  readonly bundledPackages: readonly string[];
}

/** The package name of a module id under `node_modules`, or undefined for a module that is not third-party. */
export function packageOfModule(id: string): string | undefined {
  const marker = "/node_modules/";
  const at = id.lastIndexOf(marker);
  if (at === -1) return undefined;
  const parts = id.slice(at + marker.length).split("/");
  const first = parts[0];
  if (first === undefined) return undefined;
  return first.startsWith("@") ? `${first}/${parts[1] ?? ""}` : first;
}

/**
 * Builds Studio's page with Vite's own configuration into memory (plan §4.9): nothing is written, so
 * the shared `dist/` is never touched, and the third-party packages that went into the bundle are
 * reported, so that the policy can compare them with what the contract allows.
 */
export async function buildPage(studioDirectory: string, packedPage: string, observers: readonly Plugin[] = []): Promise<BuiltPage> {
  const packages = new Set<string>();
  const collector: Plugin = {
    name: "rdd-collect-bundled-packages",
    generateBundle(_options, bundle) {
      for (const item of Object.values(bundle)) {
        if (item.type !== "chunk") continue;
        for (const id of Object.keys(item.modules)) {
          const name = packageOfModule(id);
          if (name !== undefined) packages.add(name);
        }
      }
    },
  };
  let result: unknown;
  // A production bundle whatever the environment of the process says: a test run sets NODE_ENV to "test", and Vite and the React plugin
  // then build React's development runtime, which embeds source paths. The variable is set only while the build runs and then restored.
  const before = process.env["NODE_ENV"];
  process.env["NODE_ENV"] = "production";
  try {
    result = await build({
      configFile: path.join(studioDirectory, "vite.config.ts"),
      // The configuration is imported by Node itself: the default loader would write a temporary bundle of it into the repository, and the in-memory runner does not work under the test preload that traces file access.
      configLoader: "native",
      mode: "production",
      logLevel: "silent",
      define: { "process.env.NODE_ENV": '"production"' },
      build: { write: false, emptyOutDir: false },
      // `observers` are plugins of a caller that records what the build reads, such as the presentation release tool's provenance step (Story v3/005,
      // Slice 9). They are added after the collector and never change the build's configuration.
      plugins: [collector, ...observers],
    });
  } catch (error) {
    throw new ToolFailure(`Studio's page cannot be built: ${error instanceof Error ? error.message.split("\n")[0] ?? "error" : "error"}`);
  } finally {
    if (before === undefined) delete process.env["NODE_ENV"];
    else process.env["NODE_ENV"] = before;
  }
  const outputs = (Array.isArray(result) ? result : [result]) as Array<{ output?: Array<{ type: string; fileName: string; code?: string; source?: string | Uint8Array }> }>;
  const files = new Map<string, Buffer>();
  for (const output of outputs) {
    for (const item of output.output ?? []) {
      const content = item.type === "chunk" ? item.code : item.source;
      if (content === undefined) throw new ToolFailure(`Studio's page has an output without content: ${item.fileName}`);
      files.set(`${packedPage}/${item.fileName}`, Buffer.from(content));
    }
  }
  if (files.size === 0) throw new ToolFailure("Studio's page build produced no file");
  return { files, bundledPackages: [...packages].sort() };
}
