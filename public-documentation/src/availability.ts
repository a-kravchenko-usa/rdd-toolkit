// The availability guard (Story v3/004, FR-044; a port of Landing's GT-02, apps/landing/tests/docs/availability.test.ts
// at e0f52e4c8646a86df7cbeab89f2922e80179ce61, SHA-256 de224887cf96c40597746c36ab190d953d8ec5ddcb5741bab8aa4c9328b55474,
// ported under the Product Owner's authorization of 2026-12-16, PL-2). What the Documentation may and may not offer.
// Installation: on 2026-12-21 the Product Owner had the Documentation prepared for its launch state, which ended the rules
// for an unpublished Toolkit. Now the one documented command is the only one a page may show, Installation shows it, and
// no page calls the Toolkit unpublished. A presentation release with this text is produced only once the package is on npm.
// Existing projects: the rules end when migration is no longer Experimental, by the Product Owner's decision (PM-1). RB-005,
// which they were first tied to, was resolved on 2026-12-21; that lifted none of them, because the real-agent acceptance of
// migration is unfinished. One source: the test GT-D1 and the release tool both use this module. It is not exported from the
// package entry. Pure: no `node:` module.
import { calloutMarker, parse, textOf, visit } from "./markdown.js";

/** The one documented installation command. */
export const documentedInstall = "npm install --global rdd-toolkit";

/** An invocation that would fetch or install the package. */
export const installCommand =
  /\b(npm\s+(i|install|add|exec|create)|npx|pnpm\s+(add|dlx|i|install)|yarn\s+(add|dlx|global)|bunx?\s+(add|x|install)?|brew\s+install)\b[^\n]*\brdd|\b(npx|bunx)\s+rdd/i;

/** Wording that calls the Toolkit unpublished. */
export const unpublishedWording = /\bnot yet publicly (available|installable)\b|\b(has|have) not been published\b|\bwhile RDD Toolkit is unpublished\b/i;

/** Whether a text offers an installation command other than the documented one. */
export function offersOtherInstall(text: string): boolean {
  return text.split("\n").some((line) => installCommand.test(line.replace(/\bnpm install --global rdd-toolkit(?![\w@/.-])/g, "")));
}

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

/** The text of a page's `terminal` blocks. */
export function commandsOf(markdown: string): string[] {
  const found: string[] = [];
  visit(parse(markdown), (node) => {
    if (node.type === "code" && node.lang === "terminal") found.push((node.value ?? "").trim());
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
    if (offersOtherInstall(text)) problems.push(`${file}: offers an installation command other than "${documentedInstall}"`);
    if (unpublishedWording.test(text)) problems.push(`${file}: states that the Toolkit is not published`);
  }
  const installation = files[installationPage];
  if (installation === undefined) problems.push(`${installationPage}: missing`);
  else if (!commandsOf(installation).includes(documentedInstall)) problems.push(`${installationPage}: does not show the documented installation command`);
  const existing = files[existingProjectPage];
  if (existing === undefined) problems.push(`${existingProjectPage}: missing`);
  else {
    const callouts = calloutsOf(existing);
    if (!callouts.includes("currently experimental")) problems.push(`${existingProjectPage}: does not state that it is currently experimental`);
    if (!callouts.includes("acceptance with a real agent is not complete")) problems.push(`${existingProjectPage}: does not state that the real-agent acceptance is not complete`);
    if (/\b(blocker|RB-005)\b[^.]*\bopen\b/i.test(callouts)) problems.push(`${existingProjectPage}: states that the resolved blocker is open`);
    if (blocksOf(existing).length > 0) problems.push(`${existingProjectPage}: offers something to run`);
  }
  return problems;
}
