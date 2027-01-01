import type { ProjectFile } from "@rdd-toolkit/presentation/snapshot";
import { CLAIM_PROTOCOL, DELIVERY, LOG_002, PLAN_002, PLAN_003, README, SPEC_002, TASKS_002 } from "./texts.js";

// The fictional project of the case, as files. The package's own `deriveSnapshot` reads them, as Studio's server would, so every state on the screen is what these records really say:
// nothing about a stage, a count or "unknown" is typed into the interface. The project, its people and its numbers are invented.

export const PROJECT = { name: "millrace", root: "~/code/millrace" } as const;
export type Files = Readonly<Record<string, string>>;

type Term = "Not Started" | "In Progress" | "Awaiting Approval" | "Completed" | "Skipped" | (string & {});
type Stages = readonly [Term, Term, Term, Term, Term, Term];
const N = "Not Started", P = "In Progress", A = "Awaiting Approval", C = "Completed", S = "Skipped";
const ROWS = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"] as const;
const FILES = ["01-spec.md", "02-plan.md", "02b-sandbox-notes.md", "03-tasks.md", "03-implementation-log.md", "04-reconcile.md"] as const;

interface StorySeed {
  readonly name: string;
  readonly stages: Stages;
  /** What the Story is about, in one sentence; its documents are written around it. */
  readonly about: string;
  readonly needs?: readonly string[];
  readonly slices?: readonly [done: number, all: number];
  readonly texts?: Partial<Record<(typeof FILES)[number], string>>;
}

const titleOf = (name: string): string => {
  const words = name.replace(/^\d{3}-/, "").replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const hubText = (seed: StorySeed, version: string): string => `# ${seed.name}

- **Name:** ${titleOf(seed.name)}
- **Version:** ${version}

## Relevant tags

- \`+technical/claim-protocol.md\`
- \`+product/delivery-guarantees.md\`

## Stages

| Stage | Status | Artifact |
|---|---|---|
${ROWS.map((row, at) => `| ${row} | ${seed.stages[at] as string} | ${seed.stages[at] === N || seed.stages[at] === S ? "" : `[${FILES[at] as string}](./${FILES[at] as string})`} |`).join("\n")}

## Key Decisions / Open Questions

${seed.about}
`;

const needsOf = (seed: StorySeed): readonly string[] => seed.needs ?? ["The behavior is the same after a restart.", "A failure is said in one line with its cause.", "Existing installations work without a change to their configuration."];

const specText = (seed: StorySeed): string => `# ${seed.name} — Specification

## 1. Overview

${seed.about}

## 2. Functional Requirements

${needsOf(seed).map((need, at) => `- **FR-00${String(at + 1)}** ${need}`).join("\n")}

## 3. Acceptance Criteria

${needsOf(seed).map((_, at) => `- **AC-00${String(at + 1)}** (FR-00${String(at + 1)}) Shown by an automated test on PostgreSQL 15 and 17.`).join("\n")}

## 4. Dependencies

The [claim protocol](/knowledge/fundamental/technical/claim-protocol.md) is unchanged.
`;

const planText = (seed: StorySeed): string => `# ${seed.name} — Technical Plan

For the [specification](./01-spec.md).

## 1. Approach

${seed.about} The change stays inside one module and its tests.

## 2. Verification

| Check | Covers |
|---|---|
${needsOf(seed).map((_, at) => `| SC-00${String(at + 1)} | FR-00${String(at + 1)}, AC-00${String(at + 1)} |`).join("\n")}
`;

const tasksText = (seed: StorySeed): string => {
  const [done, all] = seed.slices ?? [0, 3];
  const names = ["Schema and migration", "Core behavior", "Command line", "Failure cases", "Documentation", "Metrics", "Upgrade notes"];
  return `# ${seed.name} — Tasks\n\n## Slice List\n\n${Array.from({ length: all }, (_, at) => `- [${at < done ? "x" : " "}] **${String(at + 1)}. ${names[at % names.length] as string}**`).join("\n")}\n`;
};

const others: Record<string, (seed: StorySeed) => string> = {
  "02b-sandbox-notes.md": (seed) => `# ${seed.name} — Sandbox Notes\n\nThe output format was tried in three terminal widths. The two-line form was approved.\n`,
  "03-implementation-log.md": (seed) => `# ${seed.name} — Implementation Log\n\n## Slice 1\n\nDone as planned. All mapped tests passed.\n`,
  "04-reconcile.md": (seed) => `# ${seed.name} — Reconciliation\n\nShipped as specified. Fundamental was updated; no Issue was left open by this Story.\n`,
};

function story(folder: string, version: string, seed: StorySeed): [string, string][] {
  const at = `${folder}/${seed.name}`;
  const out: [string, string][] = [[`${at}/${seed.name}.md`, hubText(seed, version)]];
  FILES.forEach((file, index) => {
    const stage = seed.stages[index];
    if (stage === N || stage === S) return;
    const text = seed.texts?.[file] ?? (file === "01-spec.md" ? specText(seed) : file === "02-plan.md" ? planText(seed) : file === "03-tasks.md" ? tasksText(seed) : (others[file] as (seed: StorySeed) => string)(seed));
    out.push([`${at}/${file}`, text]);
  });
  return out;
}

const versionHub = (name: string, status: string, created: string, released: string, base: string, stories: readonly string[]): string => `# Version ${name}

- **Status:** ${status}
- **Base Version:** ${base === "" ? "—" : `[${base}](../${base}/${base}.md)`}
- **Created:** ${created}
- **Released:** ${released}

## Stories

| Story | Status |
|---|---|
${stories.map((name) => `| [${name}](stories/${name}/${name}.md) | Not Completed |`).join("\n")}
`;

type Row = readonly [id: string, summary: string, status: string];
const registry = (title: string, version: string, rows: readonly Row[]): string => `# ${title} — ${version}\n\n| ID | Summary | Status | Evidence |\n|---|---|---|---|\n${rows.map(([id, summary, status]) => `| ${id} | ${summary} | ${status} | |`).join("\n")}\n`;

const superstoryHub = (name: string, version: string, rows: readonly (readonly [string, string, string])[]): string => `# ${name}

- **Name:** ${titleOf(name)}
- **Version:** ${version}
- **Closure:** Not Closed

## Goal

Queues of more than 50 million jobs stay fast, because old jobs live in partitions of their own.

## Shared Decisions

- 2026-12-02: partitions are made by day, never by queue.

## Parts

| Part | Depends on | Status |
|---|---|---|
${rows.map(([part, needs, status]) => `| ${part} | ${needs} | ${status} |`).join("\n")}

## Current State

- 002: slice 2 of 4 is running.
`;

const V11: readonly StorySeed[] = [
  { name: "001-retry-backoff-policy", stages: [C, C, S, C, C, C], slices: [3, 3], about: "Retries wait longer after each failure, with a random part, so that a recovered service is not flooded." },
  { name: "002-dead-letter-inspection", stages: [C, C, S, C, P, N], slices: [3, 5], about: "Operators list, inspect and requeue dead jobs without SQL.", texts: { "01-spec.md": SPEC_002, "02-plan.md": PLAN_002, "03-tasks.md": TASKS_002, "03-implementation-log.md": LOG_002 } },
  { name: "003-lease-renewal-under-load", stages: [C, A, N, N, N, N], about: "A busy worker must renew its leases in time, or its jobs run twice.", needs: ["A renewal is never delayed by more than one third of the lease.", "A lost lease is reported once, with the job and the worker."], texts: { "02-plan.md": PLAN_003 } },
  { name: "004-batch-enqueue", stages: [P, N, N, N, N, N], about: "Producers store up to 1,000 jobs with one call and one round trip.", needs: ["A batch is stored completely or not at all.", "An invalid payload names its position in the batch."] },
  { name: "005-worker-metrics", stages: [N, N, N, N, N, N], about: "Workers report claim latency, run time and queue depth in the Prometheus text format." },
  { name: "006-idempotency-keys", stages: [C, "Done", N, N, N, N], about: "A producer can give a key, and a second job with the same key is not stored.", needs: ["A key is unique for one queue and 24 hours."] },
];

const V20: readonly StorySeed[] = [
  { name: "002-wire-protocol", stages: [A, N, N, N, N, N], about: "Workers in other languages speak to the queue through a small documented protocol." },
  { name: "003-drop-postgres-13", stages: [N, N, N, N, N, N], about: "The oldest supported PostgreSQL becomes 15." },
];
const PARTS: readonly StorySeed[] = [
  { name: "001-partition-catalog", stages: [C, C, S, C, C, C], slices: [2, 2], about: "Partitions are made ahead of time and recorded in one table." },
  { name: "002-partition-aware-claim", stages: [C, C, S, C, P, N], slices: [1, 4], about: "A claim looks only into partitions that can hold ready jobs." },
  { name: "003-online-conversion", stages: [C, C, P, N, N, N], about: "A running installation is converted without stopping its workers." },
];
const V10: readonly StorySeed[] = [
  { name: "001-claim-and-acknowledge", stages: [C, C, S, C, C, C], slices: [4, 4], about: "Workers claim jobs with a lease and acknowledge them." },
  { name: "002-scheduled-jobs", stages: [C, C, S, C, C, C], slices: [3, 3], about: "A job can start at a given time." },
  { name: "003-worker-command", stages: [C, C, C, C, C, C], slices: [5, 5], about: "One command runs workers and stops them cleanly." },
];

const ONGOING = "knowledge/ongoing";
const FUNDAMENTAL = "knowledge/fundamental";

function version(name: string, hub: string, issues: readonly Row[], blockers: readonly Row[], seeds: readonly StorySeed[]): [string, string][] {
  const at = `${ONGOING}/${name}`;
  return [
    [`${at}/${name}.md`, hub],
    [`${at}/ISSUES.md`, registry("Issues", name, issues)],
    [`${at}/RELEASE-BLOCKERS.md`, registry("Release Blockers", name, blockers)],
    ...seeds.flatMap((seed) => story(`${at}/stories`, name, seed)),
  ];
}

const doc = (title: string, ...lines: string[]): string => `# ${title}\n\n${lines.join("\n\n")}\n`;

// the methodology's version is all that the case needs of a manifest: no real file is named
const MANIFEST = JSON.stringify({ formatVersion: 1, methodologyVersion: "3.1.1", toolkitVersion: "3.1.1", integrations: [], resources: [] });

const BIG = `${ONGOING}/v2.0/stories/001-partitioned-queues`;

function normal(): Files {
  return Object.fromEntries([
    [".rdd/manifest.json", MANIFEST],
    ["README.md", README],
    [`${FUNDAMENTAL}/product/queues.md`, doc("Queues", "A queue is a name. It exists as soon as a job is stored in it.", "Each queue has its own concurrency, lease and retention. Defaults come from the configuration file.")],
    [`${FUNDAMENTAL}/product/delivery-guarantees.md`, DELIVERY],
    [`${FUNDAMENTAL}/product/operations.md`, doc("Operations", "How to size workers, watch depth and drain a queue before maintenance.", "Drain with `millrace pause <queue>`, wait until nothing is leased, then stop the workers.")],
    [`${FUNDAMENTAL}/technical/architecture.md`, doc("Architecture", "Three modules: `store` owns SQL, `claim` owns leases, `run` owns handlers. Only `store` knows the schema.", "See the [claim protocol](./claim-protocol.md) and the [storage schema](./storage-schema.md).")],
    [`${FUNDAMENTAL}/technical/claim-protocol.md`, CLAIM_PROTOCOL],
    [`${FUNDAMENTAL}/technical/storage-schema.md`, doc("Storage schema", "One table for jobs, one for queues, one for schedules. Every column is described where it is created, in `migrations/`.")],
    [`${FUNDAMENTAL}/technical/observability.md`, doc("Observability", "Workers log one line for each state change. Metrics are not built yet; they are planned for v1.1.")],
    [`${FUNDAMENTAL}/technical/claim-states.svg`, "<svg/>"],
    [`${FUNDAMENTAL}/testing/test-infrastructure.md`, doc("Test infrastructure", "Tests run against real PostgreSQL servers of versions 13, 15 and 17, each in a container.")],
    ...version("v1.0", versionHub("v1.0", "Released", "2026-06-02", "2026-09-14", "", V10.map((seed) => seed.name)), [["Q-004", "A paused queue still accepts jobs without a notice.", "Known Behavior"], ["Q-007", "The worker prints a stack trace when the database is down at start.", "Open"]], [["RB-001", "A job could be acknowledged after its lease expired.", "Resolved"]], V10),
    ...version("v1.1", versionHub("v1.1", "In Development", "2026-09-15", "—", "v1.0", V11.map((seed) => seed.name)), [["Q-007", "The worker prints a stack trace when the database is down at start.", "Open"], ["Q-011", "`millrace work` needs two Ctrl-C when a handler ignores the signal.", "Open"], ["Q-012", "The retry delay is documented in seconds and configured in milliseconds.", "Resolved"], ["Q-014", "Leases expire early when the worker's clock is ahead of the database.", "Open"], ["Q-015", "The list of queues is not sorted.", "Open"]], [["RB-002", "Jobs can run twice when a worker is under full load.", "Open"]], V11),
    [`${ONGOING}/v1.1/fixes/Q-014-clock-skew/Q-014-clock-skew.md`, doc("Q-014 Clock skew", "Expected: the lease is counted by the database clock only ([claim protocol](/knowledge/fundamental/technical/claim-protocol.md)).", "State: reproduced with a clock 45 s ahead. The worker compares `leased_until` with its own time in `renew.ts`. Next: use the database's answer.")],
    ...version("v2.0", versionHub("v2.0", "In Development", "2026-11-28", "—", "v1.1", ["001-partitioned-queues", ...V20.map((seed) => seed.name)]), [["Q-007", "The worker prints a stack trace when the database is down at start.", "Open"], ["Q-016", "The converter needs a lock on the whole table for its last step.", "Opened"]], [["RB-003", "No way back from partitions is described.", "Withdrawn"]], V20),
    [`${BIG}/001-partitioned-queues.md`, superstoryHub("001-partitioned-queues", "v2.0", [["[001-partition-catalog](./001-partition-catalog/001-partition-catalog.md)", "—", "Completed (2026-12-09)"], ["[002-partition-aware-claim](./002-partition-aware-claim/002-partition-aware-claim.md)", "001", "In Progress"], ["[003-online-conversion](./003-online-conversion/003-online-conversion.md)", "001", "Paused (2026-12-18: the lock of Q-016 comes first; waits for 002)"], ["004-partition-retention", "002", "Not Started"], ["005-partition-metrics", "—", "Proposed"]])],
    ...PARTS.flatMap((seed) => story(BIG, "v2.0", seed)),
  ] satisfies [string, string][]);
}

/** A project after two years: many versions and Stories, to see whether density holds. */
function full(): Files {
  const verbs = ["export", "import", "limit", "trace", "archive", "throttle", "replicate", "verify", "schedule", "compress"];
  const things = ["queue-settings", "job-payloads", "worker-leases", "retention-rules", "audit-events", "tenant-quotas", "cron-expressions"];
  const patterns: readonly Stages[] = [[C, C, S, C, C, C], [C, C, C, C, P, N], [C, C, S, A, N, N], [C, A, N, N, N, N], [P, N, N, N, N, N], [C, C, P, N, N, N], [N, N, N, N, N, N], [C, C, S, C, A, N]];
  const make = (seed: number, count: number, first: number, released: boolean): StorySeed[] => Array.from({ length: count }, (_, at): StorySeed => {
    const verb = verbs[(at * 3 + seed) % verbs.length] as string;
    const thing = things[(at + seed * 2) % things.length] as string;
    return { name: `${String(at + first).padStart(3, "0")}-${verb}-${thing}`, stages: released ? [C, C, S, C, C, C] : (patterns[(at + seed) % patterns.length] as Stages), slices: [at % 4, 4 + (at % 3)], about: `Users can ${verb} ${thing.replace(/-/g, " ")} from the command line.` };
  });
  const out: [string, string][] = make(1, 16, 7, false).flatMap((seed) => story(`${ONGOING}/v1.1/stories`, "v1.1", seed));
  for (let minor = 4; minor <= 9; minor++) {
    const name = `v0.${String(minor)}`;
    const seeds = make(minor, 12, 1, true);
    out.push(...version(name, versionHub(name, "Released", `2025-0${String(minor - 3)}-01`, `2025-0${String(minor - 1)}-20`, minor === 4 ? "" : `v0.${String(minor - 1)}`, seeds.map((seed) => seed.name)), Array.from({ length: 3 + minor }, (_, at): Row => [`Q-0${String(20 + minor * 10 + at)}`, "Found in use; see the Story.", at % 3 === 0 ? "Resolved" : "Known Behavior"]), [], seeds));
  }
  return { ...normal(), ...Object.fromEntries(out), ...Object.fromEntries(Array.from({ length: 24 }, (_, at) => [`${FUNDAMENTAL}/technical/modules/module-${String(at + 1).padStart(2, "0")}.md`, doc(`Module ${String(at + 1)}`, "What the module owns and which others may call it.")])) };
}

export const projectOf = (size: "normal" | "full"): Files => (size === "normal" ? normal() : full());

const encoder = new TextEncoder();
/** What the snapshot is derived from: the manifest and `knowledge/`. */
export const projectFiles = (files: Files): ProjectFile[] => Object.entries(files).filter(([path]) => path === ".rdd/manifest.json" || path.startsWith("knowledge/")).map(([path, text]) => ({ path, bytes: encoder.encode(text) }));

// ---- uncommitted changes, as Git would report them -----------------------------------------------------------------------------------------------------------------------------

export interface Change { readonly path: string; readonly kind: "modified" | "added" | "deleted"; readonly discard: "restore" | "delete" | "keep"; readonly why?: string; readonly diff: string }
export const CHANGES: readonly Change[] = [
  { path: "src/dead-letter/requeue.ts", kind: "added", discard: "delete", diff: `@@ -0,0 +1,14 @@
+import type { JobId, Tx } from "../store/types.js";
+
+const BATCH = 500;
+
+/** Returns dead jobs to their queue with a fresh attempt count. */
+export async function requeue(tx: Tx, ids: readonly JobId[], reason: string) {
+  let moved = 0;
+  for (let at = 0; at < ids.length; at += BATCH) {
+    const batch = ids.slice(at, at + BATCH);
+    moved += await tx.requeueDead(batch, reason);
+  }
+  return moved;
+}` },
  { path: "src/dead-letter/list.ts", kind: "modified", discard: "restore", diff: `@@ -18,9 +18,11 @@ export async function listDead(db: Db, filter: DeadFilter) {
   const where = [sql\`queue = \${filter.queue}\`, sql\`state = 'dead'\`];
   if (filter.name !== undefined) where.push(sql\`name = \${filter.name}\`);
-  if (filter.errorContains) where.push(sql\`last_error LIKE \${like(filter.errorContains)}\`);
+  if (filter.errorContains !== undefined) {
+    where.push(sql\`last_error ILIKE \${like(filter.errorContains)}\`);
+  }
   return db.many(sql\`SELECT * FROM millrace.jobs WHERE \${and(where)}\`);
 }` },
  { path: "src/cli/dead.ts", kind: "modified", discard: "restore", diff: `@@ -41,4 +41,10 @@ export const dead = command("dead")
   .sub("show", show)
+  .sub("requeue", requeueCommand)
   .help("List, inspect and requeue jobs that used all their attempts.");` },
  { path: "test/dead-letter/requeue.test.ts", kind: "added", discard: "delete", diff: `@@ -0,0 +1,9 @@
+it("keeps the original error in history", async () => {
+  const id = await deadJob({ error: "550 mailbox full" });
+  await requeue(tx, [id], "provider is back");
+  await run(id, () => { throw new Error("timeout"); });
+  expect(await errorsOf(id)).toEqual(["550 mailbox full", "timeout"]);
+});` },
  { path: "migrations/0014_job_errors.sql", kind: "modified", discard: "keep", why: "it is staged", diff: `@@ -6,3 +6,4 @@ CREATE TABLE millrace.job_errors (
   error   text        NOT NULL,
+  worker  text        NOT NULL,
   at      timestamptz NOT NULL DEFAULT now()
 );` },
  { path: "docs/old-dead-letter-queries.sql", kind: "deleted", discard: "restore", diff: `@@ -1,4 +0,0 @@
--- Dead jobs of one queue, newest first
-SELECT id, name, last_error FROM millrace.jobs
- WHERE queue = 'emails' AND state = 'dead'
- ORDER BY died_at DESC;` },
];
