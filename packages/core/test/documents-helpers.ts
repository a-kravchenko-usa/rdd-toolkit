import { afterEach } from "vitest";
import { mkdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { createProjectDocuments } from "../src/documents/access.js";
import type { DocumentSeams, ProjectDocuments } from "../src/documents/access.js";
import { tempDir } from "./initialization-helpers.js";

// Story v2/005 slices 2 and 3: a held project root on a real temporary tree. The working directory is process-wide state of the test
// process; every held root is released (and the previous working directory restored) after each test.
const held: ProjectDocuments[] = [];
afterEach(() => {
  for (const documents of held.splice(0)) documents.releaseRoot();
});

export interface Fixture {
  /** The temporary base directory (holds `project`, and anything a test places beside it, such as an outside folder). */
  readonly base: string;
  /** The canonical project root. */
  readonly root: string;
  readonly documents: ProjectDocuments;
}

export function fixture(hooks?: DocumentSeams): Fixture {
  const base = tempDir("rdd-core-doc-");
  const root = path.join(base, "project");
  mkdirSync(root);
  const documents = createProjectDocuments(realpathSync(root), hooks === undefined ? undefined : { hooks });
  held.push(documents);
  const result = documents.holdRoot();
  if (result.status !== "held") throw new Error(`the test root could not be held: ${JSON.stringify(result)}`);
  return { base, root: realpathSync(root), documents };
}

/** A fixture whose hooks can be set after the documents object exists (hold points need the paths). */
export function fixtureWith(makeSeams: (fixture: { base: string; root: string }) => DocumentSeams): Fixture {
  const base = tempDir("rdd-core-doc-");
  const root = path.join(base, "project");
  mkdirSync(root);
  const canonical = realpathSync(root);
  const documents = createProjectDocuments(canonical, { hooks: makeSeams({ base: realpathSync(base), root: canonical }) });
  held.push(documents);
  const result = documents.holdRoot();
  if (result.status !== "held") throw new Error(`the test root could not be held: ${JSON.stringify(result)}`);
  return { base: realpathSync(base), root: canonical, documents };
}
