/**
 * The structural rule format (format 1) and its pure functions.
 *
 * A rule set is declarative, version-keyed data that describes the file and directory contract
 * of one methodology version: which entries must exist and of what type. It is not a methodology
 * resource: it is never installed into a project and is not part of the resource-set identity.
 * Nothing here reads the filesystem or interprets any document.
 */

import { sha256Hex } from "../checksum.js";
import { isMethodologyVersion, isValidLogicalPath } from "../paths.js";

/** The only rule-set format this module understands. A different number is refused as a whole. */
export const STRUCTURE_RULES_FORMAT = 1;

/** The token that stands for the name of the nearest enclosing member folder. */
const MEMBER_TOKEN = "{member}";

export interface StructureFileRule {
  readonly name: string;
  readonly type: "file";
}

export interface StructureDirectoryRule {
  readonly name: string;
  readonly type: "directory";
  /** A present entry must have the stated type; its absence is not a finding. Its contents are never inspected. */
  readonly optional?: true;
  /** Entries required inside this directory. */
  readonly entries?: readonly StructureEntryRule[];
  /** Every non-hidden real directory inside is a member folder and must hold these entries. */
  readonly members?: { readonly entries: readonly StructureEntryRule[] };
}

export type StructureEntryRule = StructureFileRule | StructureDirectoryRule;

export interface StructureRuleSet {
  readonly format: 1;
  readonly methodologyVersion: string;
  /** Entries required at the project root. */
  readonly entries: readonly StructureEntryRule[];
}

/** The catalog is not a valid list of rule sets. The reason names fields and names, never locations. */
export class StructureRuleFormatError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "StructureRuleFormatError";
  }
}

function show(value: unknown): string {
  const text = typeof value === "string" ? value : JSON.stringify(value) ?? String(value);
  const shown = JSON.stringify(text);
  return shown.length > 80 ? `${shown.slice(0, 77)}..."` : shown;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkKeys(value: Record<string, unknown>, required: readonly string[], optional: readonly string[], where: string): void {
  const keys = Object.keys(value);
  for (const key of required) {
    if (!keys.includes(key)) throw new StructureRuleFormatError(`${where} is missing "${key}"`);
  }
  for (const key of keys) {
    if (!required.includes(key) && !optional.includes(key)) {
      throw new StructureRuleFormatError(`${where} has an unknown field ${show(key)}`);
    }
  }
}

/** The member token appears at most once, and only inside a member scope. */
function validateName(name: unknown, inMember: boolean, where: string): string {
  if (typeof name !== "string" || name.length === 0) throw new StructureRuleFormatError(`${where} has an invalid name`);
  if (name.includes("/")) throw new StructureRuleFormatError(`${where} has a name that is not a single path segment: ${show(name)}`);
  const parts = name.split(MEMBER_TOKEN);
  if (parts.length > 2) throw new StructureRuleFormatError(`${where} uses the member token more than once: ${show(name)}`);
  if (parts.length === 2 && !inMember) {
    throw new StructureRuleFormatError(`${where} uses the member token outside a member place: ${show(name)}`);
  }
  if (name.replace(MEMBER_TOKEN, "").includes("{") || name.replace(MEMBER_TOKEN, "").includes("}")) {
    throw new StructureRuleFormatError(`${where} has an invalid name: ${show(name)}`);
  }
  // A sample member name stands in for the token, so the resolved name must be a valid segment.
  if (!isValidLogicalPath(name.replace(MEMBER_TOKEN, "member"))) {
    throw new StructureRuleFormatError(`${where} has an invalid name: ${show(name)}`);
  }
  return name;
}

function validateEntries(value: unknown, inMember: boolean, where: string): StructureEntryRule[] {
  if (!Array.isArray(value)) throw new StructureRuleFormatError(`${where} is not an array`);
  const seen = new Map<string, string>();
  const result: StructureEntryRule[] = [];
  value.forEach((item, index) => {
    const here = `${where}[${index}]`;
    if (!isPlainObject(item)) throw new StructureRuleFormatError(`${here} is not an object`);
    const type = item["type"];
    if (type !== "file" && type !== "directory") throw new StructureRuleFormatError(`${here} has an invalid type: ${show(type)}`);
    const name = validateName(item["name"], inMember, here);
    const lowered = name.toLowerCase();
    const earlier = seen.get(lowered);
    if (earlier !== undefined) {
      throw new StructureRuleFormatError(
        earlier === name
          ? `${where} names ${show(name)} twice`
          : `${where} has names that differ only by case: ${show(earlier)} and ${show(name)}`,
      );
    }
    seen.set(lowered, name);

    if (type === "file") {
      checkKeys(item, ["name", "type"], [], here);
      result.push({ name, type });
      return;
    }
    checkKeys(item, ["name", "type"], ["optional", "entries", "members"], here);
    const rule: { name: string; type: "directory"; optional?: true; entries?: StructureEntryRule[]; members?: { entries: StructureEntryRule[] } } = { name, type };
    const hasEntries = item["entries"] !== undefined;
    const hasMembers = item["members"] !== undefined;
    if (item["optional"] !== undefined) {
      if (item["optional"] !== true) throw new StructureRuleFormatError(`${here} has an invalid "optional"`);
      if (hasEntries || hasMembers) {
        throw new StructureRuleFormatError(`${here} is optional and also declares entries or members, whose contents are never inspected`);
      }
      rule.optional = true;
    }
    if (hasEntries) rule.entries = validateEntries(item["entries"], inMember, `${here}.entries`);
    if (hasMembers) {
      const members = item["members"];
      if (!isPlainObject(members)) throw new StructureRuleFormatError(`${here}.members is not an object`);
      checkKeys(members, ["entries"], [], `${here}.members`);
      rule.members = { entries: validateEntries(members["entries"], true, `${here}.members.entries`) };
    }
    result.push(rule);
  });
  return result;
}

function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

/**
 * Strictly validates a catalog of rule sets and returns a deeply frozen copy. Refuses an unknown
 * format, a version that is not strict `MAJOR.MINOR.PATCH`, two sets for one version, an invalid
 * or colliding name, a misplaced member token, `optional` on an entry that has entries or members,
 * `entries` or `members` on a file, and any unknown field or wrong type.
 */
export function parseStructureRuleCatalog(value: unknown): readonly StructureRuleSet[] {
  if (!Array.isArray(value)) throw new StructureRuleFormatError("the catalog is not an array");
  const versions = new Set<string>();
  const sets = value.map((item, index): StructureRuleSet => {
    const where = `ruleSets[${index}]`;
    if (!isPlainObject(item)) throw new StructureRuleFormatError(`${where} is not an object`);
    checkKeys(item, ["format", "methodologyVersion", "entries"], [], where);
    if (item["format"] !== STRUCTURE_RULES_FORMAT) throw new StructureRuleFormatError(`${where} has an unsupported format: ${show(item["format"])}`);
    const version = item["methodologyVersion"];
    if (!isMethodologyVersion(version)) throw new StructureRuleFormatError(`${where} has an invalid methodology version: ${show(version)}`);
    if (versions.has(version)) throw new StructureRuleFormatError(`two rule sets name methodology version ${show(version)}`);
    versions.add(version);
    return { format: STRUCTURE_RULES_FORMAT, methodologyVersion: version, entries: validateEntries(item["entries"], false, `${where}.entries`) };
  });
  return deepFreeze(sets);
}

/** Exact string equality only: no range, nearest or highest version, no default. */
export function selectStructureRuleSet(catalog: readonly StructureRuleSet[], methodologyVersion: string): StructureRuleSet | undefined {
  return catalog.find((set) => set.methodologyVersion === methodologyVersion);
}

function canonicalEntry(rule: StructureEntryRule): Record<string, unknown> {
  if (rule.type === "file") return { name: rule.name, type: rule.type };
  const out: Record<string, unknown> = { name: rule.name, type: rule.type };
  if (rule.optional === true) out["optional"] = true;
  if (rule.entries !== undefined) out["entries"] = rule.entries.map(canonicalEntry);
  if (rule.members !== undefined) out["members"] = { entries: rule.members.entries.map(canonicalEntry) };
  return out;
}

/**
 * Identity of a rule set: SHA-256 over a fixed header line and the canonical serialization of
 * the set (fixed key order, no whitespace). It identifies the content of the rules, nothing else.
 */
export function structureRuleSetIdentity(set: StructureRuleSet): string {
  const canonical = JSON.stringify({
    format: set.format,
    methodologyVersion: set.methodologyVersion,
    entries: set.entries.map(canonicalEntry),
  });
  return sha256Hex(`rdd-structure-rules-v1\n${canonical}`);
}
