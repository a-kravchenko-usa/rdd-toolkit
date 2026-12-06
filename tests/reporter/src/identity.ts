import path from "node:path";

/**
 * Stable, repository-wide test identity:
 *   `<workspace dir>::<test file relative to workspace>::<suite titles> > <test title>`
 * e.g. `apps/cli::test/smoke.test.ts::@rdd-toolkit/cli > builds and resolves workspace dependencies`.
 * Renaming a workspace directory, test file, suite or test therefore creates a new identity.
 */
export function makeTestId(
  workspaceDir: string,
  fileRelativeToWorkspace: string,
  ancestorTitles: readonly string[],
  title: string,
): string {
  const posix = (p: string): string => p.split(path.sep).join("/");
  return `${posix(workspaceDir)}::${posix(fileRelativeToWorkspace)}::${[...ancestorTitles, title].join(" > ")}`;
}
