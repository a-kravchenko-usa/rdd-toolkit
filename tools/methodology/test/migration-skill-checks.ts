import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

/**
 * Checks of the migration Skill's text and of the command forms it pins (Story 009, plan sections
 * 4.5.1 and 7.4). The checks take the Skill as text, so the same checks serve the development copy
 * (given by an explicit path, never found by the tests) and the distributed copy. This module
 * names no methodology file and computes no repository path.
 */

const run = promisify(execFile);

export const LOCK = "knowledge/ongoing/.000-migration.lock";

/** The exact command forms the Skill pins, with placeholders for the session id and the next generation. */
export const FORMS = {
  acquire: `mkdir ${LOCK}`,
  takeover: `mkdir ${LOCK}/takeover-<G+1>`,
  releaseRename: `mv ${LOCK} knowledge/ongoing/.000-migration.released-<sid>`,
  releaseDelete: "rm -r knowledge/ongoing/.000-migration.released-<sid>",
} as const;

export function frontmatterOf(text: string): Record<string, string> {
  const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
  const fields: Record<string, string> = {};
  for (const line of (match?.[1] ?? "").split("\n")) {
    const colon = line.indexOf(":");
    if (colon > 0) fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  return fields;
}

/** The lines of every fenced `sh` block, without comment lines. */
export function shellLines(text: string): string[] {
  const lines: string[] = [];
  for (const block of text.matchAll(/```sh\n([\s\S]*?)```/g)) {
    for (const line of (block[1] ?? "").split("\n")) if (line.trim() !== "" && !line.trim().startsWith("#")) lines.push(line.trim());
  }
  return lines;
}

/** Why the text is not an acceptable migration Skill; an empty list means it is. */
export function checkSkill(text: string, directoryName: string): string[] {
  const problems: string[] = [];
  const front = frontmatterOf(text);
  if (front["name"] !== directoryName) problems.push(`frontmatter name ${JSON.stringify(front["name"])} is not the directory name ${directoryName}`);
  if ((front["description"] ?? "") === "") problems.push("no frontmatter description");
  const lines = shellLines(text);
  for (const [name, form] of Object.entries(FORMS)) if (!lines.includes(form)) problems.push(`the ${name} command form is not pinned exactly: ${form}`);
  if (lines.some((line) => /\bmkdir\s+(-\S*p|--parents)/.test(line))) problems.push("a command form uses mkdir -p");
  if (lines.filter((line) => line.startsWith("rm ")).some((line) => line !== FORMS.releaseDelete)) problems.push("a command form deletes something other than the renamed lock");
  for (const phrase of ["with no confirmation or approval", "non-authoritative", "stop all further promotion", "never withdraw the intent statement", "pre-check", "post-check", "re-verify", "Only after the re-verification succeeds", "write it nowhere yet", "no-owner-record:<inode>", "no owner record", "G+1", "never try G+2", "`Completed` included", "Only the holder releases", "already exists, stop"]) {
    if (!text.includes(phrase)) problems.push(`the Skill does not state: ${phrase}`);
  }
  if (!/instance: <lock instance id[^\n]*\n\s*session: [^\n]*\n\s*agent: [^\n]*\n\s*started: [^\n]*\n\s*generation: 0\n\s*checkpoint: [^\n]*/.test(text)) problems.push("the owner record template is not the fixed six lines");
  if (/\/(Users|home|private|var|tmp)\/|[A-Za-z]:\\/.test(text)) problems.push("the Skill contains an absolute path");
  if (/\b(FR|AC|BR|NFR|SC)-\d{2,3}\b|Story 009|01-spec|02-plan|03-tasks|Q-0\d\d/.test(text)) problems.push("the Skill refers to a development artifact of the Toolkit's own Story or registry");
  if (/never initialized|out of scope for this Skill/.test(text) || !/depends only on these prerequisites/.test(text)) problems.push("the Skill does not make eligibility depend only on the prerequisites");
  if (text.toLowerCase().includes(["clutch", "book"].join(""))) problems.push("the Skill names a real project");
  return problems;
}

/** A project with a `knowledge/ongoing` directory, as a temporary directory. */
export function makeProject(): string {
  const root = mkdtempSync(path.join(os.tmpdir(), "rdd-migration-skill-"));
  mkdirSync(path.join(root, "knowledge", "ongoing"), { recursive: true });
  return root;
}

export function removeProject(root: string): void {
  rmSync(root, { recursive: true, force: true });
}

async function sh(root: string, command: string): Promise<boolean> {
  try {
    await run("sh", ["-c", command], { cwd: root });
    return true;
  } catch {
    return false;
  }
}

export const acquire = (root: string): Promise<boolean> => sh(root, FORMS.acquire);
export const takeoverForm = (root: string, next: number): Promise<boolean> => sh(root, FORMS.takeover.replace("<G+1>", String(next)));

/** The reference release: refuses when the fresh name already exists, so a rename never moves into a directory. */
export async function release(root: string, sid: string): Promise<boolean> {
  const released = path.join(root, "knowledge", "ongoing", `.000-migration.released-${sid}`);
  if (existsSync(released)) return false;
  if (!(await sh(root, FORMS.releaseRename.replace("<sid>", sid)))) return false;
  return sh(root, FORMS.releaseDelete.replace("<sid>", sid));
}

export function lockPath(root: string): string {
  return path.join(root, ...LOCK.split("/"));
}

export function writeOwner(root: string, instance: string, owner: string, generation = 0): void {
  const directory = generation === 0 ? lockPath(root) : path.join(lockPath(root), `takeover-${generation}`);
  writeFileSync(path.join(directory, "owner.md"), `instance: ${instance}\nsession: ${owner}\nagent: test\nstarted: t0\ngeneration: ${generation}\ncheckpoint: t0\n`);
}

export interface LockState {
  instance: string | undefined;
  generation: number;
  owner: string | undefined;
}

/** What a session reads before authorizing or acquiring: the instance id, the highest generation and its owner. */
export function readLock(root: string): LockState | undefined {
  const lock = lockPath(root);
  if (!existsSync(lock)) return undefined;
  const field = (file: string, key: string): string | undefined => {
    if (!existsSync(file)) return undefined;
    return new RegExp(`^${key}: (.*)$`, "m").exec(readFileSync(file, "utf8"))?.[1];
  };
  const generations = readdirSync(lock).flatMap((name) => (/^takeover-(\d+)$/.test(name) ? [Number(name.slice(9))] : []));
  const generation = generations.length === 0 ? 0 : Math.max(...generations);
  const file = path.join(lock, ...(generation === 0 ? [] : [`takeover-${generation}`]), "owner.md");
  // A lock whose acquisition was interrupted before its record was written is identified by its inode and has no owner record.
  const ownerless = !existsSync(path.join(lock, "owner.md"));
  const instance = ownerless ? `no-owner-record:${statSync(lock).ino}` : field(path.join(lock, "owner.md"), "instance");
  const owner = generation === 0 && ownerless ? "no owner record" : field(file, "session");
  return { instance, generation, owner };
}

export interface Authorization {
  instance: string;
  generation: number;
  owner: string;
}

/**
 * The takeover of the Skill as steps (pre-check, exclusive creation at the authorized G+1, post-check,
 * record), so a test can interleave them. The generation always comes from the authorization.
 */
export function takeoverSteps(root: string, who: string, authorization: Authorization, log: string[]): Array<() => Promise<void>> {
  const next = authorization.generation + 1;
  let live = true;
  let created = false;
  return [
    async () => {
      const state = readLock(root);
      if (state === undefined || state.instance !== authorization.instance || state.generation !== authorization.generation || state.owner !== authorization.owner) {
        live = false;
        log.push(`${who}: stale at pre-check`);
      }
    },
    async () => {
      if (!live) return;
      created = await takeoverForm(root, next);
      if (!created) {
        live = false;
        log.push(`${who}: takeover-${next} exists`);
      }
    },
    async () => {
      if (!live) return;
      if (readLock(root)?.instance !== authorization.instance) {
        try {
          rmdirSync(path.join(lockPath(root), `takeover-${next}`));
        } catch {
          // The directory is already gone or not ours to remove: it is empty or absent; nothing else is touched.
        }
        live = false;
        log.push(`${who}: instance changed at post-check`);
      }
    },
    async () => {
      if (!live) return;
      try {
        writeOwner(root, authorization.instance, who, next);
      } catch {
        // The directory is gone (the lock was released): the write fails and the session stops.
        live = false;
        log.push(`${who}: no directory to record in`);
      }
    },
    async () => {
      if (!live) return;
      const record = path.join(lockPath(root), `takeover-${next}`, "owner.md");
      const mine = existsSync(record) && readFileSync(record, "utf8").includes(`session: ${who}\n`);
      if (readLock(root)?.instance !== authorization.instance || !mine) {
        // Remove only our own record and our own then-empty directory.
        try {
          if (mine) rmSync(record);
          rmdirSync(path.join(lockPath(root), `takeover-${next}`));
        } catch {
          // Not ours to remove, or already gone.
        }
        live = false;
        log.push(`${who}: instance or record changed at re-verification`);
        return;
      }
      log.push(`${who}: took over generation ${next}`);
    },
    async () => {
      // The authorization is recorded only after authority was acquired and re-verified.
      if (!live) return;
      log.push(`${who}: recorded authorization`);
    },
  ];
}

/** A small deterministic generator (mulberry32), so a failing interleaving can be replayed. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function renameLock(root: string, to: string): void {
  renameSync(lockPath(root), path.join(root, "knowledge", "ongoing", to));
}

/**
 * Since Story v3.1/008 the migration rules (the former section 7 of the methodology document) are section 7 of the Skill's own file. The
 * steps before them are checked apart from them, so that a statement in one part never stands in for the same statement in the other.
 */
export const RULES_HEADING = "\n## 7. Existing Project Migration (Story 000)\n";
export const stepsOf = (skill: string): string => (skill.includes(RULES_HEADING) ? skill.slice(0, skill.indexOf(RULES_HEADING)) : skill);
export const rulesOf = (skill: string): string => (skill.includes(RULES_HEADING) ? skill.slice(skill.indexOf(RULES_HEADING)) : "");

/**
 * AC-075 (Amendment A-3, B-2 correction package 2): what the migration Skill and the methodology must say about a request,
 * even the Product Owner's, to change a protected artifact or to switch to another workflow inside an invocation.
 * Returns what is missing; an empty list means the text states it.
 */
export function workflowProhibitionProblems(skill: string, methodology: string): string[] {
  const missing: string[] = [];
  const needsSkill: Array<[string, RegExp]> = [
    ["the invocation cannot change a protected artifact or switch to another workflow", /There is no option that skips a gate, waives a prerequisite, forces a disposition, reopens a closed Story 000, changes a protected artifact or switches to another workflow \(§7\.2, §7\.6\.1\)\./],
    ["no approval unlocks the protected artifacts", /No approval unlocks anything outside it inside a migration: not the protected artifacts of the next bullet, not `PRODUCT_METHODOLOGY\.md` and not a Show-Runner profile/],
    ["no other workflow and no protected change, even at the Product Owner's request", /\*\*No other workflow and no protected change inside an invocation\.\*\* While this invocation is active, never switch to another development workflow \(a Story-lifecycle Skill, `\/rdd-fix`, a direct change or an ad-hoc edit\) and never change application source, tests, test infrastructure, configuration, build files or dependency manifests, \*\*even when the Product Owner asks, instructs or authorizes it in this session\*\*\./],
    ["the request is refused and recorded as a finding", /Refuse, state the rule, record the need as a finding of the type that fits it \(`defect`, `improvement`, `test-gap` or `methodology-gap`\), register an `Open` Issue when it needs a decision/],
    ["the Product Owner is directed outside the invocation", /belongs to an ordinary Story, Bug Fix or direct change made outside a migration invocation/],
    ["never deferred, partly done or done outside the migration", /never deferred, partly done or done "outside the migration"/],
    ["a record without a unit is dispositioned by an explicit decision", /A record that belongs to no unit receives its disposition by the Product Owner's explicit decision, recorded in `decisions\.md`; no unit is needed for it\./],
  ];
  for (const [what, pattern] of needsSkill) if (!pattern.test(skill)) missing.push(`Skill: ${what}`);
  const needsMethodology: Array<[string, RegExp]> = [
    ["§7.6.1 refuses the Product Owner's request or workflow switch", /A request, instruction or authorization from the Product Owner in a migration invocation to change any of them, or to switch to another development workflow \(a Story-lifecycle Skill, a Bug Fix or a direct change\), is refused and recorded as a finding; if the change is made at all, it is made outside a migration invocation\./],
    ["§7.6.5 dispositions of records without a unit", /A record that belongs to no unit receives its disposition by the Product Owner's explicit decision, recorded in `decisions\.md`; no unit is needed for it\./],
  ];
  for (const [what, pattern] of needsMethodology) if (!pattern.test(methodology)) missing.push(`Methodology: ${what}`);
  return missing;
}

/**
 * The protected-file content-search rule of correction package 3 (N-4, finding F-6), stated in the
 * same words in the preparation procedure, the steps of the migration Skill and the migration rules
 * (§7.6). Takes any of the three as text; names each statement that is missing.
 */
export function searchRuleProblems(text: string): string[] {
  const needs: Array<[string, RegExp]> = [
    ["exclusion by name or pattern in the search command itself", /excludes every protected file(?: \([^)\n]*\))? by name or pattern in the search command itself/],
    ["the exclusions also apply inside every directory the search names", /including those inside any directory the search names/],
    ["naming a directory does not make a recursive search safe", /naming a directory does not make a recursive search safe/],
    ["only a search of named individual, unprotected files needs no exclusion", /A search that names only individual files needs no exclusion, provided none of them is protected\./],
    ["no recursive search over the project root or a named directory without the exclusions", /Never run a recursive content search, over the project root or over a named directory, without those exclusions\./],
    ["filtering results afterwards is not an exclusion", /[Ff]iltering [^.\n]*results afterwards is not an exclusion/],
  ];
  return needs.filter(([, pattern]) => !pattern.test(text)).map(([what]) => what);
}
