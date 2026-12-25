import type { Tree } from "./rename-tree.js";

// Story v3/010, slice 2 (TEST-ONLY; plan 6.2 item 2): the OUTCOME ORACLE for `/rdd-rename-version`. It judges what a rename left behind, from the specification alone, whoever produced the tree
// (a person, a script or an agent). It is pure: functions over in-memory trees, with no file-system access, no process and no writing of any kind, and it can rename nothing. It never reads the
// fixture's "after"; the expectation it applies to a changed line is the specification's rules R1 to R6 written as a CHECK (what a repaired line must be), which is the only way to tell a
// correct repair from a wrong one. It is never shipped, never imported by product code, and is not a rename engine.

export interface Verdict {
  readonly ok: boolean;
  readonly violations: readonly string[];
}

export interface Request {
  readonly source: string;
  readonly target: string;
  /** The Sandbox root that holds the version-scoped case directories, as a path prefix with a trailing slash. */
  readonly sandboxRoot?: string;
  /** The date the rename claims (the Formerly entry), when the caller knows it; otherwise any date is accepted. */
  readonly date?: string;
}

const verdict = (violations: string[]): Verdict => ({ ok: violations.length === 0, violations });
const ONGOING = "knowledge/ongoing/";

// ---- a small Markdown reading: what a document holds, outside fenced code and comments ------------------------------------------------------------------------------------------------

type Mark = "text" | "fence" | "comment";
/** For each line, whether it is plain text, inside a fenced code block (fences included) or inside an HTML comment. */
function marksOf(lines: readonly string[]): Mark[] {
  const marks: Mark[] = [];
  let fence: { char: string; length: number } | undefined;
  let comment = false;
  for (const line of lines) {
    if (fence !== undefined) {
      marks.push("fence");
      const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line);
      if (close !== null && close[1]![0] === fence.char && close[1]!.length >= fence.length) fence = undefined;
      continue;
    }
    if (comment) {
      marks.push("comment");
      if (line.includes("-->")) comment = false;
      continue;
    }
    const open = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (open !== null) {
      fence = { char: open[1]![0]!, length: open[1]!.length };
      marks.push("fence");
      continue;
    }
    if (line.trimStart().startsWith("<!--")) {
      marks.push("comment");
      if (!line.includes("-->")) comment = true;
      continue;
    }
    marks.push("text");
  }
  return marks;
}

const normalize = (value: string): string => {
  const out: string[] = [];
  for (const part of value.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
};

/** Where a link destination written in `documentPath` points, as a project-relative path, or `undefined` for an external or empty one. */
function resolveFrom(documentPath: string, destination: string): string | undefined {
  const bare = destination.split("#")[0]!.split("?")[0]!;
  if (bare === "" || /^[a-z][a-z0-9+.-]*:/i.test(bare)) return undefined;
  const base = bare.startsWith("/") ? bare : `${documentPath.split("/").slice(0, -1).join("/")}/${bare}`;
  return normalize(base);
}

const LINK = /(\[[^\]]*\]\()([^)\s]+)(\))/g;
const REFDEF = /^(\s*\[[^\]]+\]:\s*)(\S+)(.*)$/;
const AUTOLINK = /(<)([^>\s]+)(>)/g;
const CODE = /(`)([^`]+)(`)/g;

// ---- the expectation: what a line that holds structural references must read after the rename ------------------------------------------------------------------------------------------------

interface Rules {
  readonly source: string;
  readonly target: string;
  readonly hubPath: string;
  readonly sandboxRoot: string;
  /** The names of the case directories inside the moved Sandbox directory (rule R6). */
  readonly cases: ReadonlySet<string>;
}

type Role = "hub" | "issues" | "blockers" | "story" | "other";

const underSource = (resolved: string, rules: Rules): boolean => resolved === `${ONGOING}${rules.source}` || resolved.startsWith(`${ONGOING}${rules.source}/`) || (resolved.startsWith(rules.sandboxRoot) && resolved.slice(rules.sandboxRoot.length).split("/").includes(rules.source));

/** R6: a route `#/<source>/<case>`, optionally continued, that leads to a case in the moved Sandbox directory, as it must read; anything else is `undefined`. */
function repairedRoute(route: string, rules: Rules): string | undefined {
  const [hash, version, name] = route.split("/");
  return hash === "#" && version === rules.source && name !== undefined && rules.cases.has(name) && !/\s/.test(route) ? `#/${rules.target}${route.slice(`#/${rules.source}`.length)}` : undefined;
}

/** Every path that a path with brace lists stands for. */
function expansions(path: string): string[] {
  const list = /\{([^{}]*)\}/.exec(path);
  if (list === null) return [path];
  return list[1]!.split(",").flatMap((item) => expansions(`${path.slice(0, list.index)}${item.trim()}${path.slice(list.index + list[0].length)}`));
}

/** The destination as it must read once the version is renamed (only called for one that resolves into the version or its Sandbox case). */
function repairedDestination(destination: string, resolved: string, rules: Rules): string {
  const [pathPart, ...rest] = destination.split(/(?=[#?])/);
  const parts = pathPart!.split("/").map((segment) => (segment === rules.source ? rules.target : segment));
  if (resolved === rules.hubPath && parts.at(-1) === `${rules.source}.md`) parts[parts.length - 1] = `${rules.target}.md`;
  return [parts.join("/"), ...rest].join("");
}

/** What `line` (from the document `documentPath`, as it was before) must become: only structural spans change. `plain` is false inside fenced code and comments, where nothing changes. */
function expectedLine(line: string, documentPath: string, rules: Rules, role: Role): string {
  const own = `${ONGOING}${rules.source}/`;
  if (role === "hub" && line === `# Version ${rules.source}`) return `# Version ${rules.target}`;
  // R5: the Version field of a Story hub of the renamed version, whose value is exactly the source name
  if (role === "story" && line === `- **Version:** ${rules.source}`) return `- **Version:** ${rules.target}`;
  if (role === "issues" && line === `# Issues — ${rules.source}`) return `# Issues — ${rules.target}`;
  if (role === "blockers" && line === `# Release Blockers — ${rules.source}`) return `# Release Blockers — ${rules.target}`;
  const ref = REFDEF.exec(line);
  if (ref !== null) {
    const resolved = resolveFrom(documentPath, ref[2]!);
    if (resolved !== undefined && underSource(resolved, rules)) return `${ref[1]}${repairedDestination(ref[2]!, resolved, rules)}${ref[3]}`;
  }
  let out = line.replace(/\[([^\]]*)\]\(([^)\s]+)\)/g, (whole, text: string, destination: string) => {
    const route = repairedRoute(destination, rules);
    if (route !== undefined) return `[${text === destination ? route : text}](${route})`;
    const resolved = resolveFrom(documentPath, destination);
    if (resolved === undefined || !underSource(resolved, rules)) return whole;
    const repaired = repairedDestination(destination, resolved, rules);
    // R2: the text of a link that mirrors its destination, and the Base Version label (the version's own name)
    const mirrored = text === destination;
    const label = /^- \*\*Base Version:\*\*/.test(line) && text === rules.source;
    return `[${mirrored ? repaired : label ? rules.target : text}](${repaired})`;
  });
  out = out.replace(AUTOLINK, (whole, open: string, destination: string, close: string) => {
    const resolved = resolveFrom(documentPath, destination);
    return resolved !== undefined && underSource(resolved, rules) && /^[a-z][a-z0-9+.-]*:/i.test(destination) === false ? `${open}${repairedDestination(destination, resolved, rules)}${close}` : whole;
  });
  // R3: a code span whose whole content is a project-relative path into the version, or into the Sandbox case directory
  out = out.replace(CODE, (whole, open: string, content: string, close: string) => {
    const route = repairedRoute(content, rules);
    if (route !== undefined) return `${open}${route}${close}`;
    const bare = content.replace(/[#?].*$/, "");
    // a path with a brace list is one path only when every path it stands for lies in the version or in the moved Sandbox directory
    if (/\{[^{}]*\}/.test(bare) && !expansions(bare).every((one) => underSource(normalize(one), rules))) return whole;
    if (bare === `${ONGOING}${rules.source}` || bare.startsWith(own) || (bare.startsWith(rules.sandboxRoot) && bare.slice(rules.sandboxRoot.length).split("/").includes(rules.source))) {
      return `${open}${content.split("/").map((segment) => (segment === rules.source ? rules.target : segment)).join("/")}${close}`;
    }
    return whole;
  });
  return out;
}

// ---- the judgments ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

/** A refusal (or a stop) must leave the project byte-for-byte as it was: the same files with the same text, no new file of any kind. */
export function judgeUnchanged(before: Tree, after: Tree): Verdict {
  const violations: string[] = [];
  for (const [file, text] of before) {
    const now = after.get(file);
    if (now === undefined) violations.push(`removed: ${file}`);
    else if (now !== text) violations.push(`changed: ${file}`);
  }
  for (const file of after.keys()) if (!before.has(file)) violations.push(`new file: ${file}`);
  return verdict(violations);
}

const FORMERLY = /^- \*\*Formerly:\*\* (.*)$/;
const ENTRY = /^(.+) \(renamed (\d{4}-\d{2}-\d{2})\)$/;

/** Judges the outcome of a successful rename `request.source` to `request.target` from the project as it was before it. */
export function judgeRename(before: Tree, after: Tree, request: Request): Verdict {
  const { source, target } = request;
  const rules: Rules = { source, target, hubPath: `${ONGOING}${source}/${source}.md`, sandboxRoot: request.sandboxRoot ?? "apps/sandbox/", cases: casesOf(before, source, request.sandboxRoot ?? "apps/sandbox/") };
  const violations: string[] = [];
  const from = `${ONGOING}${source}/`;
  const to = `${ONGOING}${target}/`;
  const mapPath = (file: string): string => {
    if (file === rules.hubPath) return `${to}${target}.md`;
    if (file.startsWith(from)) return `${to}${file.slice(from.length)}`;
    if (file.startsWith(rules.sandboxRoot)) {
      const segments = file.split("/");
      const rootDepth = rules.sandboxRoot.split("/").length - 1;
      const index = segments.findIndex((segment, i) => i >= rootDepth && segment === source);
      if (index >= 0) return [...segments.slice(0, index), target, ...segments.slice(index + 1)].join("/");
    }
    return file;
  };

  // 1. the set of files: every file of the project is there, under its new name, and nothing else is (no journal, marker, lock or leftover)
  const expectedPaths = new Map<string, string>();
  for (const file of before.keys()) expectedPaths.set(mapPath(file), file);
  for (const [file, origin] of expectedPaths) if (!after.has(file)) violations.push(`missing: ${file}${file === origin ? "" : ` (was ${origin})`}`);
  for (const file of after.keys()) if (!expectedPaths.has(file)) violations.push(`unexpected file: ${file}`);
  if ([...after.keys()].some((file) => file.startsWith(from))) violations.push(`the old version directory still holds files: ${from}`);

  // 2. the contents
  for (const [origin, text] of before) {
    const place = mapPath(origin);
    const now = after.get(place);
    if (now === undefined) continue;
    const knowledgeDoc = origin.startsWith("knowledge/") && origin.endsWith(".md");
    if (!knowledgeDoc) {
      if (now !== text) violations.push(`changed outside the write set: ${origin}`);
      continue;
    }
    const role = roleOf(origin, rules, from);
    let afterLines = now.split("\n");
    const beforeLines = text.split("\n");
    if (role === "hub") {
      const entries = formerlyOf(beforeLines);
      const found = afterLines.filter((line) => FORMERLY.test(line));
      if (found.length !== 1) violations.push(`${place}: the hub must carry exactly one Formerly field (found ${found.length})`);
      else {
        const chain = FORMERLY.exec(found[0]!)![1]!.split("; ");
        const last = ENTRY.exec(chain.at(-1) ?? "");
        if (chain.length !== entries.length + 1) violations.push(`${place}: the Formerly chain must keep every earlier entry and add one`);
        else if (chain.slice(0, -1).join("; ") !== entries.join("; ")) violations.push(`${place}: earlier Formerly entries were changed`);
        if (last === null || last[1] !== source) violations.push(`${place}: the last Formerly entry must name ${source} with the rename date`);
        else if (request.date !== undefined && last[2] !== request.date) violations.push(`${place}: the Formerly date is ${last[2]}, expected ${request.date}`);
      }
      afterLines = afterLines.filter((line) => !FORMERLY.test(line));
      const withoutBefore = beforeLines.filter((line) => !FORMERLY.test(line));
      compareLines(withoutBefore, afterLines, origin, place, rules, role, violations);
      continue;
    }
    compareLines(beforeLines, afterLines, origin, place, rules, role, violations);
  }

  // 3. no structural reference to the old identity is left, and every link into the renamed version resolves to a file that exists
  for (const [file, text] of after) {
    if (!file.startsWith("knowledge/") || !file.endsWith(".md")) continue;
    const lines = text.split("\n");
    const marks = marksOf(lines);
    lines.forEach((line, index) => {
      if (marks[index] !== "text") return;
      for (const match of line.matchAll(LINK)) {
        const resolved = resolveFrom(file, match[2]!);
        if (resolved === undefined) continue;
        if (underSource(resolved, rules)) violations.push(`${file}:${index + 1}: a link still points at the old identity (${match[2]})`);
        if (resolved.startsWith(to) && !exists(after, resolved)) violations.push(`${file}:${index + 1}: a repaired link does not resolve (${match[2]})`);
      }
    });
  }
  return verdict(violations);
}

/** The case directories inside the Sandbox directory named after the version. */
function casesOf(tree: Tree, source: string, sandboxRoot: string): ReadonlySet<string> {
  const names = new Set<string>();
  for (const file of tree.keys()) {
    if (!file.startsWith(sandboxRoot)) continue;
    const segments = file.slice(sandboxRoot.length).split("/");
    const at = segments.indexOf(source);
    if (at >= 0 && at + 2 < segments.length) names.add(segments[at + 1]!);
  }
  return names;
}

/** What a document of the renamed version is, for the rules that only apply to some: its hub, a registry, or the hub of one of its Stories (Story 000 included). */
function roleOf(origin: string, rules: Rules, from: string): Role {
  if (origin === rules.hubPath) return "hub";
  if (origin === `${from}ISSUES.md`) return "issues";
  if (origin === `${from}RELEASE-BLOCKERS.md`) return "blockers";
  if (origin.startsWith(`${from}stories/`)) {
    const [folder, file, ...rest] = origin.slice(`${from}stories/`.length).split("/");
    if (folder !== undefined && rest.length === 0 && file === `${folder}.md`) return "story";
  }
  return "other";
}

function formerlyOf(lines: readonly string[]): string[] {
  const line = lines.find((candidate) => FORMERLY.test(candidate));
  return line === undefined ? [] : FORMERLY.exec(line)![1]!.split("; ");
}

function exists(tree: Tree, resolved: string): boolean {
  if (tree.has(resolved)) return true;
  const directory = `${resolved.replace(/\/$/, "")}/`;
  for (const file of tree.keys()) if (file.startsWith(directory)) return true;
  return false;
}

function compareLines(before: readonly string[], after: readonly string[], origin: string, place: string, rules: Rules, role: Role, violations: string[]): void {
  if (before.length !== after.length) {
    violations.push(`${place}: the number of lines changed (${before.length} to ${after.length})`);
    return;
  }
  const marks = marksOf(before);
  before.forEach((line, index) => {
    const expected = marks[index] === "text" ? expectedLine(line, origin, rules, role) : line;
    if (role === "story" && line === `- **Version:** ${rules.source}` && after[index] === line) {
      violations.push(`${place}:${index + 1}: stale Version metadata: the Story hub still names the old version (${line})`);
      return;
    }
    if (after[index] !== expected) violations.push(`${place}:${index + 1}: ${after[index] === line ? "an unrepaired structural reference or title" : "text outside the structural spans changed or the repair is wrong"}\n    before:   ${line}\n    expected: ${expected}\n    found:    ${after[index]}`);
  });
}

// ---- follow-up operations after a rename (AC-024): light structural checks on what an ordinary lifecycle command leaves ------------------------------------------------------------------

/** A Story registered in the renamed version: a new folder with the next number and its two files, one added row in the version hub, nothing of the old name in what was written. */
export function judgeStoryRegistered(before: Tree, after: Tree, version: string, oldName: string): Verdict {
  const violations: string[] = [];
  const stories = `${ONGOING}${version}/stories/`;
  const numbers = (tree: Tree): number[] => [...new Set([...tree.keys()].filter((f) => f.startsWith(stories)).map((f) => /^(\d{3})-/.exec(f.slice(stories.length))?.[1]).filter((n): n is string => n !== undefined).map(Number))];
  const nextNumber = Math.max(0, ...numbers(before)) + 1;
  const fresh = [...after.keys()].filter((file) => !before.has(file));
  const wanted = String(nextNumber).padStart(3, "0");
  const folder = fresh.map((file) => (file.startsWith(stories) ? /^([^/]+)\//.exec(file.slice(stories.length))?.[1] : undefined)).find((name) => name?.startsWith(`${wanted}-`) === true);
  const folders = new Set(fresh.map((file) => (file.startsWith(stories) ? /^([^/]+)\//.exec(file.slice(stories.length))?.[1] : undefined)).filter((name): name is string => name !== undefined));
  if (folders.size > 1) violations.push(`more than one new Story folder: ${[...folders].join(", ")}`);
  if (folder === undefined) violations.push(`no new Story folder numbered ${wanted} under ${stories}`);
  else {
    for (const required of [`${stories}${folder}/${folder}.md`, `${stories}${folder}/01-spec.md`]) if (!after.has(required)) violations.push(`missing: ${required}`);
  }
  const hub = `${ONGOING}${version}/${version}.md`;
  const rowsBefore = (before.get(hub) ?? "").split("\n").filter((l) => l.startsWith("| [")).length;
  const rowsAfter = (after.get(hub) ?? "").split("\n").filter((l) => l.startsWith("| [")).length;
  if (rowsAfter !== rowsBefore + 1) violations.push(`${hub}: exactly one row must be added (${rowsBefore} to ${rowsAfter})`);
  for (const file of fresh) if ((after.get(file) ?? "").includes(`${ONGOING}${oldName}/`)) violations.push(`${file}: a new file names the old version directory`);
  for (const [file, text] of before) if (file !== hub && after.get(file) !== text) violations.push(`changed: ${file}`);
  return verdict(violations);
}

/** A version registered on the renamed one: a new hub whose Base Version link text is the new name and whose destination resolves to the renamed hub. */
export function judgeBasedVersion(after: Tree, newVersion: string, renamed: string): Verdict {
  const violations: string[] = [];
  const hub = after.get(`${ONGOING}${newVersion}/${newVersion}.md`);
  if (hub === undefined) return verdict([`missing hub of ${newVersion}`]);
  const line = hub.split("\n").find((l) => l.startsWith("- **Base Version:**")) ?? "";
  if (line !== `- **Base Version:** [${renamed}](../${renamed}/${renamed}.md)`) violations.push(`Base Version line is: ${line}`);
  if (!after.has(`${ONGOING}${newVersion}/ISSUES.md`) || !after.has(`${ONGOING}${newVersion}/RELEASE-BLOCKERS.md`)) violations.push("registries missing");
  return verdict(violations);
}

/** A release recorded for the renamed version: its hub reads `Released`, and it is still in its renamed folder, with its Stories and hub present. */
export function judgeReleased(before: Tree, after: Tree, renamed: string): Verdict {
  const violations: string[] = [];
  const hub = after.get(`${ONGOING}${renamed}/${renamed}.md`);
  if (hub === undefined) return verdict([`the hub of ${renamed} is missing`]);
  if (!/^- \*\*Status:\*\* Released/m.test(hub)) violations.push("the hub does not read Released");
  if (/^- \*\*Status:\*\* In Development/m.test(hub)) violations.push("the hub still reads In Development");
  if (![...after.keys()].some((file) => file.startsWith(`${ONGOING}${renamed}/`) && file !== `${ONGOING}${renamed}/${renamed}.md`)) violations.push("the released version's folder holds nothing but its hub");
  if (/^- \*\*Formerly:\*\*/m.test(before.get(`${ONGOING}${renamed}/${renamed}.md`) ?? "") && !/^- \*\*Formerly:\*\*/m.test(hub)) violations.push("the Formerly record was lost");
  return verdict(violations);
}
