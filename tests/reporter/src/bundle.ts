import type { TestedState } from "./report.js";
import type { ExecutedWorkspace } from "./runner.js";

/**
 * The result bundle of one Linux run (Story v2.2/004, plan §5): what the container executed, handed to the reporter, which alone
 * writes `tests/status/TEST-STATUS.md`. The bundle holds results in the identity form of the macOS suites; the reporter puts the
 * variant in front when it records them.
 */
export const BUNDLE_FORMAT = "rdd-linux-run-bundle/1";

export interface BundleWorkspace {
  dir: string;
  name: string;
  executed: Array<{ testId: string; outcome: "passed" | "failed"; executedAt: string; failure?: string }>;
  notExecuted: string[];
  loadFailures: string[];
  vitestExit: number | null;
  noResult: boolean;
}

export interface Bundle {
  format: typeof BUNDLE_FORMAT;
  variant: string;
  /** The tested state of the working tree that was copied into the container, taken on the host before and after the run. */
  revision: string;
  tree: string;
  /** True when no vitest argument narrowed the run, so that the skipped tests are exactly the tests the platform excludes. */
  complete: boolean;
  /** Facts about the machine that ran it, for the record; never interpreted. */
  environment: Record<string, string>;
  workspaces: BundleWorkspace[];
}

export function makeBundle(variant: string, state: TestedState, complete: boolean, environment: Record<string, string>, workspaces: readonly ExecutedWorkspace[]): Bundle {
  return {
    format: BUNDLE_FORMAT,
    variant,
    revision: state.revision,
    tree: state.tree,
    complete,
    environment,
    workspaces: workspaces.map((ws) => ({ ...ws, executed: ws.executed.map((test) => ({ ...test })) })),
  };
}

export class BundleError extends Error {}

const isText = (value: unknown): value is string => typeof value === "string" && value.length > 0;

/** Reads a bundle strictly: anything unexpected is refused instead of guessed. */
export function parseBundle(text: string): Bundle {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new BundleError("The bundle is not valid JSON");
  }
  const bundle = data as Partial<Bundle> | null;
  if (typeof bundle !== "object" || bundle === null || bundle.format !== BUNDLE_FORMAT) throw new BundleError(`The bundle is not of the format ${BUNDLE_FORMAT}`);
  if (!isText(bundle.variant) || !isText(bundle.revision) || !isText(bundle.tree) || typeof bundle.complete !== "boolean") throw new BundleError("The bundle lacks its variant, revision, tree state or completeness");
  if (typeof bundle.environment !== "object" || bundle.environment === null || !Array.isArray(bundle.workspaces)) throw new BundleError("The bundle lacks its environment or its workspaces");
  for (const ws of bundle.workspaces as BundleWorkspace[]) {
    if (!isText(ws.dir) || !Array.isArray(ws.executed) || !Array.isArray(ws.notExecuted) || !Array.isArray(ws.loadFailures)) throw new BundleError("A workspace of the bundle is malformed");
    for (const test of ws.executed) {
      if (!isText(test.testId) || (test.outcome !== "passed" && test.outcome !== "failed") || !isText(test.executedAt)) throw new BundleError(`A result of the bundle is malformed (${String(test.testId)})`);
    }
  }
  return bundle as Bundle;
}
