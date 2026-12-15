import type { RequiredDisclosure } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";

/** One tagged claim of the statement: `- <canonical sentence> <!-- claim: <type> key=value ... -->`. */
export interface Claim {
  readonly type: string;
  readonly fields: Readonly<Record<string, string>>;
  readonly sentence: string;
  readonly line: number;
}

export interface ParsedStatement {
  readonly claims: Claim[];
  /** Lines that name a platform, a Node version or a network claim without a claim tag. */
  readonly untagged: { line: number; text: string }[];
}

const TAG = /^- (.*?) <!-- claim: ([a-z-]+)((?: [a-z-]+=[^ >]+)*) -->$/;
const CLAIM_WORDS = /\b(macOS|Linux|Windows|Node(?:\.js)? [0-9]|Node\.js|network|verified|supported)\b/i;

function fieldsOf(text: string): Record<string, string> {
  return Object.fromEntries([...text.matchAll(/ ([a-z-]+)=([^ >]+)/g)].map((match) => [match[1] as string, match[2] as string]));
}

/** Parses a statement into tagged claims, and finds list lines that make a claim without a tag. */
export function parseStatement(text: string): ParsedStatement {
  const claims: Claim[] = [];
  const untagged: { line: number; text: string }[] = [];
  text.split("\n").forEach((raw, index) => {
    const line = raw.trimEnd();
    const match = TAG.exec(line);
    if (match !== null) {
      claims.push({ type: match[2] as string, fields: fieldsOf(match[3] ?? ""), sentence: match[1] as string, line: index + 1 });
    } else if (line.startsWith("- ") && CLAIM_WORDS.test(line)) {
      untagged.push({ line: index + 1, text: line });
    }
  });
  return { claims, untagged };
}

/**
 * The one sentence a claim of a given type and fields may have (plan §4.10). Disclosures take the
 * contract's own wording. Wording is as strong as the evidence allows and no stronger (FR-016).
 */
export function canonicalSentence(claim: Pick<Claim, "type" | "fields">, disclosures: readonly RequiredDisclosure[]): string | undefined {
  const f = claim.fields;
  switch (claim.type) {
    case "verified":
      return `Verified: ${f["os"] ?? "?"} ${f["os-version"] ?? "?"} (${f["arch"] ?? "?"}) with Node.js ${f["node"] ?? "?"}, installed with npm ${f["npm"] ?? "?"}.`;
    case "linux":
      if (f["outcome"] === "full") return `Linux: full Linux verification (Node.js ${f["node"] ?? "?"}).`;
      if (f["outcome"] === "partial") return `Linux: partial Linux verification: ${f["passed"] ?? "?"} passed, ${f["failed"] ?? "?"} failed, ${f["excluded"] ?? "?"} excluded.`;
      if (f["outcome"] === "not-verified") return `Linux: not verified (${(f["reason"] ?? "?").replace(/_/g, " ")}).`;
      return undefined;
    case "studio":
      return `Studio: verified on ${f["os"] ?? "?"} ${f["os-version"] ?? "?"} (${f["arch"] ?? "?"}) with Node.js ${f["node"] ?? "?"}, started from the installed package; the checks of Studio's page, channel, observation, documents, refusals, records, search and Working Tree ran with every non-loopback connection blocked, and its terminal, command, archive and continuous-session checks ran without that block.`;
    case "not-rerun": {
      const target = f["target"] ?? "";
      const what = target === "linux" ? "the Linux run" : /^node-\d+\.\d+\.\d+$/.test(target) ? `the macOS run under Node.js ${target.slice(5)}` : "?";
      return `Not re-run for this candidate: ${what} (${(f["reason"] ?? "?").replace(/_/g, " ")}).`;
    }
    case "studio-browsers":
      return `Studio's page was checked by hand in ${f["browser"] ?? "?"} ${f["version"] ?? "?"} on macOS ${f["os-version"] ?? "?"}.`;
    case "windows":
      return "Windows: not supported and not verified.";
    case "isolation":
      return `Isolation: ${(f["claim"] ?? "?").replace(/_/g, " ")} (evidence ${f["evidence"] ?? "?"}).`;
    case "disclosure":
      return disclosures.find((item) => item.id === f["id"])?.description;
    default:
      return undefined;
  }
}

/** Findings of the statement alone: sentences that are not canonical, untagged claims, and missing disclosures. */
export function checkStatementForm(statement: ParsedStatement, disclosures: readonly RequiredDisclosure[]): Finding[] {
  const findings: Finding[] = [];
  for (const claim of statement.claims) {
    const wanted = canonicalSentence(claim, disclosures);
    if (wanted === undefined || wanted !== claim.sentence) {
      findings.push({ code: "non-canonical-claim", path: `PLATFORMS.md:${String(claim.line)}`, message: `the sentence is not the canonical one for its claim tag (${claim.type})` });
    }
  }
  for (const line of statement.untagged) findings.push({ code: "untagged-claim", path: `PLATFORMS.md:${String(line.line)}`, message: "a line names a platform, a Node version or a claim of support without a claim tag" });
  const present = new Set(statement.claims.filter((claim) => claim.type === "disclosure").map((claim) => claim.fields["id"]));
  for (const disclosure of disclosures) {
    if (!present.has(disclosure.id)) findings.push({ code: "missing-disclosure", path: "PLATFORMS.md", message: `the required disclosure "${disclosure.id}" is absent` });
  }
  return sortFindings(findings);
}
