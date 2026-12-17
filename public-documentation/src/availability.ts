// The availability guard (Story v3/004, FR-044; a port of Landing's GT-02, apps/landing/tests/docs/availability.test.ts
// at e0f52e4c8646a86df7cbeab89f2922e80179ce61, SHA-256 de224887cf96c40597746c36ab190d953d8ec5ddcb5741bab8aa4c9328b55474,
// ported under the Product Owner's authorization of 2026-12-16, PL-2). What the Documentation may not offer while RDD
// Toolkit is unpublished and while migrating an existing project is experimental. These are publication restrictions:
// the installation rules end when the Toolkit is published; the existing-project rules end when RB-005 is resolved and
// the behavior verified, each by the Product Owner's decision (PM-1). One source: the test GT-D1 and the release tool
// both use this module. It is not exported from the package entry. Pure: no `node:` module.
import { calloutMarker, parse, textOf, visit } from "./markdown.js";

/** An invocation that would fetch or install the unpublished package. */
export const installCommand =
  /\b(npm\s+(i|install|add|exec|create)|npx|pnpm\s+(add|dlx|i|install)|yarn\s+(add|dlx|global)|bunx?\s+(add|x|install)?|brew\s+install)\b[^\n]*\brdd|\b(npx|bunx)\s+rdd/i;

export const installationPage = "content/getting-started/installation.md";
export const existingProjectPage = "content/getting-started/existing-project.md";

/** The languages of a page's fenced blocks. */
export function blocksOf(markdown: string): string[] {
  const found: string[] = [];
  visit(parse(markdown), (node) => {
    if (node.type === "code") found.push(node.lang ?? "");
  });
  return found;
}

/** The text of a page's callouts. */
export function calloutsOf(markdown: string): string {
  const found: string[] = [];
  visit(parse(markdown), (node) => {
    if (node.type === "blockquote" && calloutMarker(node) !== null) found.push(textOf(node));
  });
  return found.join("\n");
}

/** Each broken availability restriction, as a message naming the file; empty when all hold. */
export function availabilityProblems(files: Readonly<Record<string, string>>): string[] {
  const problems: string[] = [];
  for (const [file, text] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    if (installCommand.test(text)) problems.push(`${file}: offers an installation command for the unpublished Toolkit package`);
  }
  const installation = files[installationPage];
  if (installation === undefined) problems.push(`${installationPage}: missing`);
  else {
    if (!calloutsOf(installation).includes("Installation is not yet publicly available")) problems.push(`${installationPage}: does not state that installation is not yet publicly available`);
    if (blocksOf(installation).length > 0) problems.push(`${installationPage}: offers something to run`);
  }
  const existing = files[existingProjectPage];
  if (existing === undefined) problems.push(`${existingProjectPage}: missing`);
  else {
    const callouts = calloutsOf(existing);
    if (!callouts.includes("currently experimental")) problems.push(`${existingProjectPage}: does not state that it is currently experimental`);
    if (!callouts.includes("is still open")) problems.push(`${existingProjectPage}: does not state that the blocker is still open`);
    if (/\b(blocker|RB-005)\b[^.]*\b(is|was)\s+(now\s+)?resolved\b/i.test(callouts)) problems.push(`${existingProjectPage}: states that the blocker is resolved`);
    if (blocksOf(existing).length > 0) problems.push(`${existingProjectPage}: offers something to run`);
  }
  return problems;
}
