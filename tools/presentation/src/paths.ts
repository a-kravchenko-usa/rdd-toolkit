// The repository layout the presentation tools work on (Story v3/004, plan §1.1).
import path from "node:path";

export interface Layout {
  root: string;
  workspace: string;
  releases: string;
  ledger: string;
  staging: string;
}

export const WORKSPACE = "public-documentation";
export const RELEASES = "presentation-releases";
export const STAGING = ".presentation-release-staging";
export const DOCUMENTATION_PACKAGE = "@rdd-toolkit/public-documentation";
/** The workspace and the package of the presentation artifact (Story v3/005). */
export const PRESENTATION_WORKSPACE = "packages/presentation";
export const PRESENTATION_PACKAGE = "@rdd-toolkit/presentation";

export function layoutOf(root: string): Layout {
  const releases = path.join(root, RELEASES);
  return { root, workspace: path.join(root, WORKSPACE), releases, ledger: path.join(releases, "ledger.jsonl"), staging: path.join(root, STAGING) };
}

/** The file name `npm pack` gives a package: `@scope/name` at `1.2.3` is `scope-name-1.2.3.tgz`. */
export const tarballName = (name: string, version: string): string => `${name.replace(/^@/, "").replace("/", "-")}-${version}.tgz`;

/** The changelog in the repository root, which the Documentation artifact carries beside its pages (Story v3.1/006). */
export const CHANGELOG = "CHANGELOG.md";
