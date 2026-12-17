// Approval entries (Story v3/004, plan §1.9, correction 6). The tool checks an entry's form at the tagged revision. It
// cannot know that a person decided: an entry is written only to record the Product Owner's verbatim statement, and
// becomes effective when the Product Owner commits it and tags that commit. A mention is never an approval.
import { showFile } from "./git.js";
import { PRODUCT_OWNER } from "./manifest.js";

export type ApprovalType = "internal-release" | "public-presentation";

export interface ApprovalEntry {
  anchor: string;
  heading: string;
  type: string | null;
  release: string | null;
  decidedBy: string | null;
  date: string | null;
  decision: string | null;
  scope: string | null;
}

const HEADING = /^### (Approval PA-\d{3}: (internal-release|public-presentation) of (\S+))\s*$/;

/** The anchor a Markdown renderer gives a heading: lower case, punctuation removed, spaces as hyphens. */
export const anchorOf = (heading: string): string =>
  heading
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");

/** Every approval entry of a Markdown document, with its fields as written. */
export function parseApprovals(markdown: string): ApprovalEntry[] {
  const lines = markdown.split("\n");
  const entries: ApprovalEntry[] = [];
  lines.forEach((line, index) => {
    const match = HEADING.exec(line);
    if (!match) return;
    const fields = new Map<string, string>();
    for (let i = index + 1; i < lines.length && !/^#{1,6} /.test(lines[i]!); i++) {
      const field = /^- \*\*([A-Za-z ]+):\*\* (.*)$/.exec(lines[i]!);
      if (field && !fields.has(field[1]!)) fields.set(field[1]!, field[2]!.trim());
    }
    entries.push({
      anchor: anchorOf(match[1]!),
      heading: match[1]!,
      type: fields.get("Type") ?? null,
      release: fields.get("Release") ?? null,
      decidedBy: fields.get("Decided by") ?? null,
      date: fields.get("Date") ?? null,
      decision: fields.get("Decision") ?? null,
      scope: fields.get("Scope") ?? null,
    });
  });
  return entries;
}

const QUOTED = /^(".+"|“.+”)$/s;

function validDate(value: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value <= today;
}

export type ApprovalCheck = { ok: true; entry: ApprovalEntry; record: string } | { ok: false; problems: string[] };

/** Checks an approval reference `path#anchor` at a revision (the release's tag) for one type and release. */
export function checkApproval(root: string, revision: string, reference: string, type: ApprovalType, release: string, today: string): ApprovalCheck {
  const hash = reference.indexOf("#");
  if (hash <= 0) return { ok: false, problems: [`the approval reference ${reference} is not <path>#<anchor>`] };
  const file = reference.slice(0, hash);
  const anchor = reference.slice(hash + 1);
  const text = showFile(root, revision, file);
  if (!text) return { ok: false, problems: [`the approval record ${file} does not exist at ${revision}; an entry only in the working tree is not an approval`] };
  const entries = parseApprovals(text.toString("utf8"));
  const matching = entries.filter((entry) => entry.anchor === anchor);
  if (matching.length !== 1) {
    return { ok: false, problems: [`${reference} resolves to ${matching.length} approval entries at ${revision}; exactly one "### Approval PA-NNN: ${type} of ${release}" entry is required (a mention is not an approval)`] };
  }
  const entry = matching[0]!;
  const problems: string[] = [];
  if (entry.type !== type) problems.push(`${reference}: Type is ${JSON.stringify(entry.type)}, not ${type}`);
  if (entry.release !== release) problems.push(`${reference}: Release is ${JSON.stringify(entry.release)}, not ${release}`);
  if (!entry.heading.endsWith(`${type} of ${release}`)) problems.push(`${reference}: the heading names another type or release`);
  if (entry.decidedBy !== PRODUCT_OWNER) problems.push(`${reference}: Decided by is ${JSON.stringify(entry.decidedBy)}, not ${PRODUCT_OWNER}`);
  if (entry.date === null || !validDate(entry.date, today)) problems.push(`${reference}: Date ${JSON.stringify(entry.date)} is not a valid date on or before ${today}`);
  if (entry.decision === null || !QUOTED.test(entry.decision) || entry.decision.replace(/["“”]/g, "").trim() === "") problems.push(`${reference}: Decision is not a non-empty quotation`);
  if (entries.filter((other) => other.type === type && other.release === release).length > 1) problems.push(`${reference}: ${file} holds more than one ${type} entry for ${release}`);
  return problems.length > 0 ? { ok: false, problems } : { ok: true, entry, record: reference };
}
