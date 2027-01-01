// The long documents of the fictional project "millrace" (a durable job queue on PostgreSQL). Everything is invented for this case.

export const README = `# millrace

A durable job queue that lives in your PostgreSQL database. No broker, no extra service to run.

- **Transactional enqueue.** A job is stored in the same transaction as the data it belongs to.
- **At-least-once delivery** with leases, backoff and a dead-letter store.
- **One binary for workers**, one small library for producers.

## Quick start

\`\`\`shell
npm install millrace
npx millrace migrate --url "$DATABASE_URL"
npx millrace work --queue emails --concurrency 8
\`\`\`

## Project knowledge

How the queue works, and what is being built, is in \`knowledge/\`. Start with the [claim protocol](knowledge/fundamental/technical/claim-protocol.md).
`;

export const CLAIM_PROTOCOL = `# Claim protocol

How a worker takes a job, keeps it and gives it back. Verified against \`src/claim/\` on 2026-12-11.

## States

| State | Meaning | Leaves it by |
|---|---|---|
| \`ready\` | May be claimed once \`run_at\` has passed | claim |
| \`leased\` | One worker holds it until \`leased_until\` | ack, fail, expiry |
| \`done\` | Acknowledged; kept for the retention period | retention |
| \`dead\` | All attempts used | requeue, discard |

## Claiming

A worker claims in one statement, so no job is given twice while its lease lasts:

\`\`\`sql
UPDATE millrace.jobs SET state = 'leased', leased_by = $1,
       leased_until = now() + $2::interval, attempt = attempt + 1
 WHERE id IN (SELECT id FROM millrace.jobs
               WHERE queue = $3 AND state = 'ready' AND run_at <= now()
               ORDER BY priority DESC, run_at
               LIMIT $4 FOR UPDATE SKIP LOCKED)
RETURNING *;
\`\`\`

## Leases

- The default lease is **60 seconds**. A worker renews at one third of it.
- A lease that expires returns the job to \`ready\`. The attempt still counts.
- A worker that wakes after expiry finds its token stale and **must not** acknowledge.

## Limits

Delivery is at least once. A handler that is not idempotent can run twice when a worker stalls longer than its lease.
`;

export const DELIVERY = `# Delivery guarantees

What a producer and a handler may rely on.

1. A job that was committed is delivered **at least once**, or ends in the dead-letter store.
2. Jobs of one queue start in priority order. Their completion order is not promised.
3. A job is never lost by a worker crash, a restart or a failover to a synchronous replica.

> Exactly-once processing is not offered. Use an idempotency key in the handler where a second run would do harm.
`;

export const SPEC_002 = `# 002-dead-letter-inspection — Specification

**Approved by the Product Owner on 2026-12-14.**

## 1. Overview

Jobs that used all their attempts go to the dead-letter store. Today an operator needs SQL to see why. This Story adds three commands: list dead jobs, look at one, and put it back into its queue.

## 2. Problem Statement

When a mail provider was down for two hours, 4,112 jobs died. The operator could not tell which had failed for that reason and which were broken for good, and requeued all of them. 380 failed again.

## 3. Functional Requirements

- **FR-001** \`millrace dead list\` shows dead jobs of one queue, newest first, with id, name, attempts, time of death and the first line of the last error.
- **FR-002** The list can be narrowed by job name, by time and by a text in the error.
- **FR-003** \`millrace dead show <id>\` prints the payload, every attempt with its error, and the worker that ran it.
- **FR-004** \`millrace dead requeue\` returns one job, or all jobs that a filter matches, to \`ready\` with a fresh attempt count.
- **FR-005** Requeueing more than one job names the number first and asks. \`--yes\` answers for scripts.
- **FR-006** The earlier errors stay in the job's history.

## 4. Business Rules

- **BR-1** A payload field listed in \`redact\` is never printed.
- **BR-2** A requeued job keeps its id and its priority.

## 5. Acceptance Criteria

- **AC-001** (FR-001) With 4,000 dead jobs the first page appears within one second.
- **AC-002** (FR-004, FR-006) A requeued job runs again and shows both the old and the new errors.
- **AC-003** (FR-005) Answering "no" changes nothing.
- **AC-004** (BR-1) A redacted field prints as \`[redacted]\`, also in JSON output.

## 6. Out of Scope

A web view, editing a payload, and automatic requeueing. The rules of claiming are unchanged: see [Claim protocol](../../../../fundamental/technical/claim-protocol.md).

## 7. Open Questions

None.
`;

export const PLAN_002 = `# 002-dead-letter-inspection — Technical Plan

**Approved by the Product Owner on 2026-12-15.** For the approved [specification](./01-spec.md).

## 1. Approach

Dead jobs stay in \`millrace.jobs\`. One partial index makes the list fast, and the errors move from a single column to a history table.

## 2. Schema

| Object | Change |
|---|---|
| \`jobs_dead_idx\` | New partial index on \`(queue, died_at DESC) WHERE state = 'dead'\` |
| \`job_errors\` | New table: job, attempt, worker, error, at |
| \`jobs.last_error\` | Kept and filled for one version, then dropped |

## 3. Modules

\`\`\`ts
export interface DeadFilter {
  readonly queue: string;
  readonly name?: string;
  readonly since?: Date;
  readonly errorContains?: string;
}

export function listDead(db: Db, filter: DeadFilter, page: Page): Promise<DeadJob[]>;
export function requeue(tx: Tx, ids: readonly JobId[], reason: string): Promise<number>;
\`\`\`

## 4. Risks

- **A requeue of thousands of jobs** floods the workers. It runs in batches of 500, each in its own transaction.
- **Old workers** still write \`last_error\` only. The list reads both until v1.2.

## 5. Scenarios

- [x] **SC-001** List, filter, show
- [x] **SC-002** Redaction in text and JSON
- [ ] **SC-003** Requeue one and many
- [ ] **SC-004** Refuse without \`--yes\` when there is no terminal
`;

export const TASKS_002 = `# 002-dead-letter-inspection — Tasks

Approved by the Product Owner on 2026-12-15.

## Slice List

- [x] **1. Error history table and migration**
  - **Requirements:** FR-006
  - **Verify:** migration test on a filled database
- [x] **2. List with filters**
  - **Requirements:** FR-001, FR-002; AC-001
- [x] **3. Show one job, with redaction**
  - **Requirements:** FR-003, BR-1; AC-004
- [ ] **4. Requeue with a question**
  - **Requirements:** FR-004, FR-005, BR-2; AC-002, AC-003
  - **Verify:** SC-003, SC-004
- [ ] **5. Documentation and help texts**
`;

export const LOG_002 = `# 002-dead-letter-inspection — Implementation Log

## Slice 1 — 2026-12-16

Migration \`0014_job_errors\` written and run against a database of 2.1 million jobs: 11 s, no lock longer than 40 ms. 212 tests passed.

## Slice 2 — 2026-12-17

The list reads the partial index. First page of 4,000 dead jobs: 38 ms.

One failed attempt: the filter by error text ignored letter case in SQL but not in the count. Fixed, both use \`ILIKE\`.

## Slice 3 — 2026-12-18

Redaction runs before formatting, so JSON and text share it.
`;

/** What another program wrote to the plan of 003 while the page held unsaved text (the conflict of the States screen). */
export const PLAN_003 = `# 003-lease-renewal-under-load — Technical Plan

For the approved [specification](./01-spec.md). **Awaiting approval.**

## 1. Cause

Renewals wait in the same connection pool as handlers. With all connections busy, a renewal can wait longer than the lease.

## 2. Change

- Renewals get one connection of their own.
- One statement renews every lease of a worker at once.
- The renewal starts at one third of the lease, as today.

## 3. Verification

| Check | Limit |
|---|---|
| Renewal delay, 64 busy handlers | 200 ms at p99 |
| Leases lost in ten minutes | 0 |

## 4. Risks

A worker needs one more connection. \`max_connections\` in small installations must be checked in the documentation.
`;
export const PLAN_003_MINE = PLAN_003.replace("- Renewals get one connection of their own.", "- Renewals get one reserved connection, opened at start.").replace("| Renewal delay, 64 busy handlers | 200 ms at p99 |", "| Renewal delay, 64 busy handlers | 150 ms at p99 |");
export const PLAN_003_DISK = PLAN_003.replace("- One statement renews every lease of a worker at once.", "- One statement renews every lease of a worker at once, in batches of 200.").replace("| Renewal delay, 64 busy handlers | 200 ms at p99 |", "| Renewal delay, 64 busy handlers | 250 ms at p99 |");
