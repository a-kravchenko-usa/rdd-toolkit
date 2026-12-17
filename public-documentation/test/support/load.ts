import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { DocumentationInput } from "../../src/index.js";

export const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

function list(directory: string, prefix: string): string[] {
  return readdirSync(path.join(directory, prefix), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
}

/** The validator's input read from a directory laid out like the workspace: `documentation.json`, `content/`, `media/`. */
export function loadInput(directory: string = workspace): DocumentationInput {
  const files: Record<string, string> = {};
  for (const file of list(directory, "content")) files[file] = readFileSync(path.join(directory, file), "utf8");
  return {
    documentation: JSON.parse(readFileSync(path.join(directory, "documentation.json"), "utf8")) as unknown,
    files,
    media: list(directory, "media"),
  };
}
