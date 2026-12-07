import type { StructureEntryRule, StructureRuleSet } from "@rdd-toolkit/methodology";
import { examineEntry } from "../initialization/entry-examination.js";
import type { Listings } from "../initialization/entry-examination.js";
import { codeOf } from "../initialization/entry-examination.js";
import { isSafeReadSegment } from "../initialization/project-file-system.js";
import type { ProjectFileSystem } from "../initialization/project-file-system.js";
import type { UnverifiableReason } from "../initialization/adoption-types.js";
import { problemCode, reasonOf } from "./reason.js";
import type { NotVerifiedNotice, ValidationFinding } from "./types.js";

// The generic application of a structural rule set (FR-008 to FR-012). It names no layout
// entry: every name, type and shape comes from the rule set, which is data. Only existence and
// types are examined; no document is opened, and a directory that no rule asks about is never
// listed. Nothing here writes.

const MEMBER_TOKEN = "{member}";

interface Context {
  readonly fileSystem: ProjectFileSystem;
  readonly listings: Listings;
  readonly findings: ValidationFinding[];
  readonly notices: NotVerifiedNotice[];
}

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const join = (directory: string, name: string): string => (directory === "" ? name : `${directory}/${name}`);

/** What a rule says about the inside of a directory; two rules with the same contents rule can be merged. */
function contentsOf(rule: StructureEntryRule): string {
  return rule.type === "file" ? "file" : JSON.stringify({ entries: rule.entries ?? null, members: rule.members ?? null });
}

interface Requirement {
  readonly name: string;
  readonly rule: StructureEntryRule;
  readonly optional: boolean;
}

/**
 * PD-10: resolves the names of one directory's required entries and groups them by the
 * comparison `examineEntry` uses for case variants. A group of one is a requirement. Equal names
 * of the same type and contents rule merge (required if any is required). Anything else, or names
 * that differ only by case, is a collision: none of the group is examined and one notice names
 * them. Decided from the resolved names alone, so every volume gives the same result.
 */
function resolveRequirements(directory: string, entries: readonly StructureEntryRule[], member: string | undefined, context: Context): Requirement[] {
  const groups = new Map<string, Array<{ name: string; rule: StructureEntryRule }>>();
  for (const rule of entries) {
    const name = member === undefined ? rule.name : rule.name.replace(MEMBER_TOKEN, member);
    const key = name.toLowerCase();
    const group = groups.get(key);
    if (group === undefined) groups.set(key, [{ name, rule }]);
    else group.push({ name, rule });
  }
  const requirements: Requirement[] = [];
  for (const group of groups.values()) {
    const [first] = group;
    if (first === undefined) continue;
    const same = group.every((g) => g.name === first.name && g.rule.type === first.rule.type && contentsOf(g.rule) === contentsOf(first.rule));
    if (same) {
      requirements.push({ name: first.name, rule: first.rule, optional: group.every((g) => g.rule.type === "directory" && g.rule.optional === true) });
    } else {
      const names = [...new Set(group.map((g) => g.name))].sort(compare);
      context.notices.push({ code: "layout-rule-collision", check: "knowledge-layout", path: directory === "" ? "." : directory, names });
    }
  }
  return requirements.sort((a, b) => compare(a.name, b.name));
}

function unusable(context: Context, path: string, type: "file" | "directory", reason: UnverifiableReason): void {
  context.findings.push({ severity: "error", code: problemCode(reason, "layout-unusable"), path, type, reason });
}

/** Applies `entries` inside `directory`, a real directory the caller has examined (or the project root). */
async function applyEntries(context: Context, directory: string, entries: readonly StructureEntryRule[], member: string | undefined): Promise<void> {
  if (entries.length === 0) return;
  const listing = await context.listings.get(directory);
  if (!listing.ok) {
    unusable(context, directory, "directory", { kind: "cannot-examine", code: listing.code });
    return;
  }
  for (const requirement of resolveRequirements(directory, entries, member, context)) {
    const path = join(directory, requirement.name);
    const rule = requirement.rule;
    const hasChildren = rule.type === "directory" && ((rule.entries?.length ?? 0) > 0 || rule.members !== undefined);
    const found = await examineEntry(context.fileSystem, context.listings, path, rule.type, listing.names, hasChildren);
    if (found.kind === "absent") {
      if (!requirement.optional) context.findings.push({ severity: "error", code: "layout-missing", path, type: rule.type });
    } else if (found.kind === "problem") {
      unusable(context, path, rule.type, reasonOf(found));
    } else if (found.kind === "directory" && rule.type === "directory") {
      await applyEntries(context, path, rule.entries ?? [], member);
      if (rule.members !== undefined) await applyMembers(context, path, rule.members.entries);
    }
  }
}

/**
 * A member place: every non-hidden real directory inside is a member folder and must hold the
 * member entries. A link is not followed and cannot be verified as a folder, so it is reported
 * rather than skipped (it could hide a whole folder from the report); other non-directories are
 * extras and are never reported.
 */
async function applyMembers(context: Context, directory: string, entries: readonly StructureEntryRule[]): Promise<void> {
  const listing = await context.listings.get(directory);
  if (!listing.ok) return;
  for (const name of listing.names.filter((n) => !n.startsWith(".")).sort(compare)) {
    const path = join(directory, name);
    if (!isSafeReadSegment(name)) {
      unusable(context, path, "directory", { kind: "cannot-examine", code: "EINVAL" });
      continue;
    }
    let info;
    try {
      info = await context.fileSystem.inspect(path);
    } catch (error) {
      unusable(context, path, "directory", { kind: "cannot-examine", code: codeOf(error) });
      continue;
    }
    if (info === undefined) continue;
    if (info.type === "symbolic") unusable(context, path, "directory", { kind: "symbolic" });
    else if (info.type === "directory") await applyEntries(context, path, entries, name);
  }
}

export interface LayoutResult {
  readonly findings: ValidationFinding[];
  readonly notices: NotVerifiedNotice[];
}

/** FR-008 to FR-012: applies the selected rule set to the project. */
export async function applyLayout(fileSystem: ProjectFileSystem, listings: Listings, rules: StructureRuleSet): Promise<LayoutResult> {
  const context: Context = { fileSystem, listings, findings: [], notices: [] };
  await applyEntries(context, "", rules.entries, undefined);
  return { findings: context.findings, notices: context.notices };
}
