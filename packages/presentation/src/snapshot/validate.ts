/**
 * The rules of the contract `snapshot` 1 (Story v3/005, Slice 7; FR-007 to FR-009, plan-contracts §4).
 *
 * `validateSnapshot` reads a value and reports every problem in it, each naming the rule it breaks. It changes nothing: it repairs no
 * value, supplies no default and drops no field. The order of the problems is fixed by the value alone: the snapshot's version, then
 * `methodology`, `knowledge` (depth first, in the order the entries are given), `records`, and last the rules that hold between members.
 * A rule that needs a value another rule has already refused is not applied, so one fault is reported once.
 *
 * The `S2` rules are the closed sets of the records message. RDD Studio's page accepts a `records` message through this function, so
 * there is one implementation of them.
 */

/** One broken rule: the rule's id, where it is broken (`$` is the snapshot itself) and a sentence about it. */
export interface Problem {
  readonly rule: string;
  readonly path: string;
  readonly message: string;
}

const RULES = [
  // S1: structure, types and bounds
  ["S1-snapshot", "A snapshot is an object."],
  ["S1-version", "`snapshot` is the number 1."],
  ["S1-area", "`knowledge` is an object."],
  ["S1-presence", "The area's `presence` is `present`, `absent`, `symbolic` or `not-directory`."],
  ["S1-node-presence", "Only an area whose presence is `present` has a `node`."],
  ["S1-incomplete", "`incomplete`, where given, is an object with `notRead`, an array of strings, and `more`, a whole number of at least 0."],
  ["S1-entry", "The area's `node` and each of an entry's `children` is an object."],
  ["S1-name", "An entry's `name` is a string that is not empty."],
  ["S1-type", "An entry's `type` is `directory`, `file`, `symbolic` or `other`."],
  ["S1-size", "An entry's `size`, where given, is a finite number of at least 0."],
  ["S1-unreadable", "An entry's `unreadable`, where given, is `true`."],
  ["S1-hidden", "An entry's `hidden`, where given, is a whole number of at least 1."],
  ["S1-children", "An entry's `children`, where given, is an array, and only a `directory` has them."],
  ["S1-order", "An entry's `children` are sorted by name, by UTF-16 code unit."],
  ["S1-duplicate", "No two `children` of one entry have the same name."],
  ["S1-entries", "The tree holds at most 20,000 entries below the area's `node`."],
  ["S1-levels", "No entry lies more than 32 levels below the area's `node`."],
  // S2: the closed sets of the records
  ["S2-records", "`records` is an object whose `type` is `records`."],
  ["S2-status", "The records' `status` is `pending`, `unsupported`, `failed` or `read`."],
  ["S2-development", "Records that were read say `development` as `true` or `false`."],
  ["S2-versions", "Records that were read have `versions`, an array of objects."],
  ["S2-stories", "Records that were read have `stories`, an array of objects."],
  ["S2-path", "Each version's and each Story's `path` is a string that is not empty."],
  ["S2-version-status", "A version's `status` is `In Development`, `Released` or one reason: `{ \"no\": \"missing\" | \"unreadable\" | \"invalid\" | \"ambiguous\" }`."],
  ["S2-release-date", "A version's `released` is `null`, a date written `YYYY-MM-DD`, or one reason."],
  ["S2-registry", "A version's `issues` and `blockers` are each one reason, or an object with `open`, a whole number of at least 0, and optionally `unknownRows`, a reason class, and nothing else."],
  ["S2-stages", "A Story's `stages` are an array of six entries, in the contract's order."],
  ["S2-stage-term", "Each stage is `Not Started`, `In Progress`, `Awaiting Approval`, `Completed` or one reason; the third, Sandbox, may also be `Skipped`."],
  ["S2-slices", "A Story's `slices` are an array of booleans or one reason."],
  ["S2-superstories", "Records that were read may have `superstories`, an array of objects, each with a `path` that is a string and not empty."],
  ["S2-closure", "A Superstory's `closed` is `null`, a date written `YYYY-MM-DD`, or one reason."],
  ["S2-parts", "A Superstory's `parts` are one reason, or an array of objects with `part` and `status` and nothing else."],
  ["S2-part", "A part's `part` is one reason, or an object with `number`, three digits other than `000`, and `name`, a string without spaces or slashes, together at most 255 characters with the hyphen between them, and nothing else."],
  ["S2-part-status", "A part's `status` is `Proposed`, `Not Started`, `In Progress`, `Paused`, `Completed`, `Removed` or one reason."],
  ["S2-hub", "A Story's `hub`, where given, is `missing`, `unreadable`, `ambiguous` or `neither`."],
  // S3: the methodology fields
  ["S3-methodology", "`methodology` is an object."],
  ["S3-declared", "`methodology.declared` is a string that is not empty, or `null`."],
  ["S3-bundled", "`methodology.bundled` is a string that is not empty, or `null`."],
  ["S3-development", "`methodology.development` is `true`, `false` or `null`."],
  ["S3-declared-unread", "`methodology.declared` is `null` when the records were not read."],
  ["S3-development-unknown", "`methodology.development` is `null` when the records were not read: what is unknown is not a confirmed `false`."],
  ["S3-development-read", "`methodology.development` equals `records.development` when the records were read."],
] as const;

type RuleId = (typeof RULES)[number][0];

/** Every rule of the contract, in the order of the list above. */
export const SNAPSHOT_RULES: ReadonlyArray<{ readonly id: string; readonly text: string }> = Object.freeze(RULES.map(([id, text]) => Object.freeze({ id, text })));

const TEXTS = new Map<string, string>(RULES);

/** The observation's bounds (FR-008): entries below the area's node, and levels below it. */
const MAX_ENTRIES = 20_000;
const MAX_LEVELS = 32;

const PRESENCES: ReadonlySet<unknown> = new Set(["present", "absent", "symbolic", "not-directory"]);
const TYPES: ReadonlySet<unknown> = new Set(["directory", "file", "symbolic", "other"]);
const STATUSES: ReadonlySet<unknown> = new Set(["pending", "unsupported", "failed", "read"]);
const REASONS: ReadonlySet<unknown> = new Set(["missing", "unreadable", "invalid", "ambiguous"]);
const VERSION_STATUSES: ReadonlySet<unknown> = new Set(["In Development", "Released"]);
const STAGE_TERMS: ReadonlySet<unknown> = new Set(["Not Started", "In Progress", "Awaiting Approval", "Completed"]);
const PART_STATUSES: ReadonlySet<unknown> = new Set(["Proposed", "Not Started", "In Progress", "Paused", "Completed", "Removed"]);
const HUB_PROBLEMS: ReadonlySet<unknown> = new Set(["missing", "unreadable", "ambiguous", "neither"]);
const STAGE_ROWS = 6;
const SANDBOX_ROW = 2;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PART_NUMBER = /^(?!000)\d{3}$/;
const PART_NAME = /^[^\s/\\]+$/;
/** A folder's longest name, without the three digits and the hyphen before a part's own. */
const MAX_PART_NAME = 255 - 4;

type Report = (rule: RuleId, path: string) => void;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown, least: number): boolean => typeof value === "number" && Number.isInteger(value) && value >= least;
/** A non-value: exactly one reason class and nothing beside it. */
const isReason = (value: unknown): boolean => isObject(value) && Object.keys(value).length === 1 && REASONS.has(value["no"]);

function checkTree(root: unknown, rootPath: string, report: Report): void {
  let entries = 0;
  let full = false;
  const visit = (value: unknown, path: string, level: number): void => {
    if (level > MAX_LEVELS) return report("S1-levels", path);
    if (!isObject(value)) return report("S1-entry", path);
    const name = value["name"];
    if (typeof name !== "string" || name === "") report("S1-name", `${path}.name`);
    if (!TYPES.has(value["type"])) report("S1-type", `${path}.type`);
    const size = value["size"];
    if (size !== undefined && (typeof size !== "number" || !Number.isFinite(size) || size < 0)) report("S1-size", `${path}.size`);
    if (value["unreadable"] !== undefined && value["unreadable"] !== true) report("S1-unreadable", `${path}.unreadable`);
    if (value["hidden"] !== undefined && !isCount(value["hidden"], 1)) report("S1-hidden", `${path}.hidden`);
    const children = value["children"];
    if (children === undefined) return;
    if (!Array.isArray(children)) return report("S1-children", `${path}.children`);
    // An entry whose type is already refused says nothing about whether it may have children.
    if (TYPES.has(value["type"]) && value["type"] !== "directory") report("S1-children", `${path}.children`);
    const names = new Set<string>();
    let previous: string | undefined;
    for (let index = 0; index < children.length; index++) {
      if (full) return;
      if (++entries > MAX_ENTRIES) {
        full = true;
        return report("S1-entries", rootPath);
      }
      const child: unknown = children[index];
      const childPath = `${path}.children[${index}]`;
      const childName = isObject(child) ? child["name"] : undefined;
      if (typeof childName === "string" && childName !== "") {
        if (names.has(childName)) report("S1-duplicate", childPath);
        else if (previous !== undefined && previous > childName) report("S1-order", childPath);
        names.add(childName);
        previous = childName;
      }
      visit(child, childPath, level + 1);
    }
  };
  visit(root, rootPath, 0);
}

function checkArea(value: unknown, report: Report): void {
  if (!isObject(value)) return report("S1-area", "$.knowledge");
  const presence = value["presence"];
  if (!PRESENCES.has(presence)) report("S1-presence", "$.knowledge.presence");
  const marker = value["incomplete"];
  if (marker !== undefined) {
    const notRead = isObject(marker) ? marker["notRead"] : undefined;
    if (!isObject(marker) || !Array.isArray(notRead) || !Array.from(notRead as unknown[]).every((path) => typeof path === "string") || !isCount(marker["more"], 0)) report("S1-incomplete", "$.knowledge.incomplete");
  }
  if (value["node"] === undefined) return;
  if (PRESENCES.has(presence) && presence !== "present") report("S1-node-presence", "$.knowledge.node");
  checkTree(value["node"], "$.knowledge.node", report);
}

function checkRegistry(value: unknown, path: string, report: Report): void {
  if (isReason(value)) return;
  if (!isObject(value) || !isCount(value["open"], 0)) return report("S2-registry", path);
  if (Object.keys(value).some((key) => key !== "open" && key !== "unknownRows")) return report("S2-registry", path);
  if (value["unknownRows"] !== undefined && !REASONS.has(value["unknownRows"])) report("S2-registry", path);
}

function checkVersion(value: unknown, path: string, report: Report): void {
  if (!isObject(value)) return report("S2-versions", path);
  if (typeof value["path"] !== "string" || value["path"] === "") report("S2-path", `${path}.path`);
  if (!VERSION_STATUSES.has(value["status"]) && !isReason(value["status"])) report("S2-version-status", `${path}.status`);
  const released = value["released"];
  if (released !== null && !(typeof released === "string" ? DATE.test(released) : isReason(released))) report("S2-release-date", `${path}.released`);
  checkRegistry(value["issues"], `${path}.issues`, report);
  checkRegistry(value["blockers"], `${path}.blockers`, report);
}

function checkStory(value: unknown, path: string, report: Report): void {
  if (!isObject(value)) return report("S2-stories", path);
  if (typeof value["path"] !== "string" || value["path"] === "") report("S2-path", `${path}.path`);
  const stages = value["stages"];
  if (!Array.isArray(stages) || stages.length !== STAGE_ROWS) report("S2-stages", `${path}.stages`);
  else {
    for (let row = 0; row < STAGE_ROWS; row++) {
      const term: unknown = stages[row];
      if (!STAGE_TERMS.has(term) && !(row === SANDBOX_ROW && term === "Skipped") && !isReason(term)) report("S2-stage-term", `${path}.stages[${row}]`);
    }
  }
  const slices = value["slices"];
  if (Array.isArray(slices) ? !Array.from(slices as unknown[]).every((slice) => typeof slice === "boolean") : !isReason(slices)) report("S2-slices", `${path}.slices`);
  if (value["hub"] !== undefined && !HUB_PROBLEMS.has(value["hub"])) report("S2-hub", `${path}.hub`);
}

const hasOnly = (value: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(value).every((key) => keys.includes(key));
const isPartName = (value: unknown): boolean =>
  isObject(value) && hasOnly(value, ["number", "name"]) && typeof value["number"] === "string" && PART_NUMBER.test(value["number"]) && typeof value["name"] === "string" && value["name"].length <= MAX_PART_NAME && PART_NAME.test(value["name"]);

function checkSuperstory(value: unknown, path: string, report: Report): void {
  if (!isObject(value) || typeof value["path"] !== "string" || value["path"] === "") return report("S2-superstories", path);
  const closed = value["closed"];
  if (closed !== null && !(typeof closed === "string" ? DATE.test(closed) : isReason(closed))) report("S2-closure", `${path}.closed`);
  const parts = value["parts"];
  if (isReason(parts)) return;
  if (!Array.isArray(parts)) return report("S2-parts", `${path}.parts`);
  for (let index = 0; index < parts.length; index++) {
    const row: unknown = parts[index];
    const at = `${path}.parts[${index}]`;
    if (!isObject(row) || !hasOnly(row, ["part", "status"])) {
      report("S2-parts", at);
      continue;
    }
    if (!isReason(row["part"]) && !isPartName(row["part"])) report("S2-part", `${at}.part`);
    if (!PART_STATUSES.has(row["status"]) && !isReason(row["status"])) report("S2-part-status", `${at}.status`);
  }
}

function checkRecords(value: unknown, report: Report): void {
  if (!isObject(value) || value["type"] !== "records") return report("S2-records", "$.records");
  if (!STATUSES.has(value["status"])) return report("S2-status", "$.records.status");
  if (value["status"] !== "read") return;
  if (typeof value["development"] !== "boolean") report("S2-development", "$.records.development");
  const versions = value["versions"];
  if (!Array.isArray(versions)) report("S2-versions", "$.records.versions");
  else for (let index = 0; index < versions.length; index++) checkVersion(versions[index], `$.records.versions[${index}]`, report);
  const stories = value["stories"];
  if (!Array.isArray(stories)) report("S2-stories", "$.records.stories");
  else for (let index = 0; index < stories.length; index++) checkStory(stories[index], `$.records.stories[${index}]`, report);
  const superstories = value["superstories"];
  if (superstories === undefined) return;
  if (!Array.isArray(superstories)) report("S2-superstories", "$.records.superstories");
  else for (let index = 0; index < superstories.length; index++) checkSuperstory(superstories[index], `$.records.superstories[${index}]`, report);
}

const isVersionText = (value: unknown): boolean => value === null || (typeof value === "string" && value !== "");

/**
 * Every problem of `value` as a snapshot, in a deterministic order; an empty list when it is one. Total for any value, and it changes
 * nothing of what it reads.
 */
export function validateSnapshot(value: unknown): Problem[] {
  const problems: Problem[] = [];
  const report: Report = (rule, path) => void problems.push({ rule, path, message: TEXTS.get(rule) as string });
  if (!isObject(value)) {
    report("S1-snapshot", "$");
    return problems;
  }
  if (value["snapshot"] !== 1) report("S1-version", "$.snapshot");
  const methodology = value["methodology"];
  if (!isObject(methodology)) report("S3-methodology", "$.methodology");
  else {
    if (!isVersionText(methodology["declared"])) report("S3-declared", "$.methodology.declared");
    if (!isVersionText(methodology["bundled"])) report("S3-bundled", "$.methodology.bundled");
    if (methodology["development"] !== null && typeof methodology["development"] !== "boolean") report("S3-development", "$.methodology.development");
  }
  checkArea(value["knowledge"], report);
  checkRecords(value["records"], report);

  // Between members: applied only where the records say whether they were read.
  const records = value["records"];
  if (!isObject(methodology) || !isObject(records) || records["type"] !== "records" || !STATUSES.has(records["status"])) return problems;
  const declared = methodology["declared"];
  const development = methodology["development"];
  if (records["status"] !== "read") {
    if (isVersionText(declared) && declared !== null) report("S3-declared-unread", "$.methodology.declared");
    if (typeof development === "boolean") report("S3-development-unknown", "$.methodology.development");
  } else if (typeof records["development"] === "boolean" && (development === null || typeof development === "boolean") && development !== records["development"]) {
    report("S3-development-read", "$.methodology.development");
  }
  return problems;
}
