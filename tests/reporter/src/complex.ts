import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { Workspace } from "./workspaces.js";

/**
 * The complex infrastructure tests of this repository (`tests/complex-tests.json`, Story v2.4/004, TEST_METHODOLOGY.md §5). A run of
 * the ordinary set leaves exactly these files out; every other test is ordinary. The list is checked before any test runs, so a
 * renamed or removed file cannot silently change the selection.
 */
export const COMPLEX_TESTS_PATH = "tests/complex-tests.json";

export interface ComplexTest {
  /** Repository-relative POSIX path of a test file. */
  path: string;
  reason: string;
}

const TEST_FILE = /\.(test|spec)\.[cm]?[jt]sx?$/;

export function parseComplexTests(text: string): ComplexTest[] {
  let data: { format?: unknown; entries?: unknown } | null;
  try {
    data = JSON.parse(text) as { format?: unknown; entries?: unknown } | null;
  } catch {
    throw new Error(`${COMPLEX_TESTS_PATH} is not valid JSON`);
  }
  if (data?.format !== 1 || !Array.isArray(data.entries)) throw new Error(`${COMPLEX_TESTS_PATH} is not of format 1`);
  const seen = new Set<string>();
  return data.entries.map((entry: unknown) => {
    const { path: file, reason } = (entry ?? {}) as { path?: unknown; reason?: unknown };
    if (typeof file !== "string" || file === "" || typeof reason !== "string" || reason.trim() === "") throw new Error(`${COMPLEX_TESTS_PATH}: an entry needs a path and a reason`);
    if (seen.has(file)) throw new Error(`${COMPLEX_TESTS_PATH}: duplicate entry ${file}`);
    seen.add(file);
    return { path: file, reason };
  });
}

/** The listed files per workspace directory, relative to it. Throws for an entry that is no test file of a known workspace. */
export function excludedByWorkspace(repoRoot: string, workspaces: readonly Workspace[], entries: readonly ComplexTest[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const { path: file } of entries) {
    const workspace = workspaces.find((w) => file.startsWith(`${w.dir}/`));
    const full = path.join(repoRoot, file);
    if (workspace === undefined || path.posix.normalize(file) !== file || !TEST_FILE.test(file) || !existsSync(full) || !statSync(full).isFile()) {
      throw new Error(`${COMPLEX_TESTS_PATH}: ${file} is not a test file of a known workspace`);
    }
    out.set(workspace.dir, [...(out.get(workspace.dir) ?? []), file.slice(workspace.dir.length + 1)]);
  }
  return out;
}

export function readComplexTests(repoRoot: string, workspaces: readonly Workspace[]): Map<string, string[]> {
  return excludedByWorkspace(repoRoot, workspaces, parseComplexTests(readFileSync(path.join(repoRoot, COMPLEX_TESTS_PATH), "utf8")));
}
