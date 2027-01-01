import type { CommandId } from "@rdd-toolkit/presentation/commands";

// What the mock terminals print. Nothing runs: an agent's work is a list of lines that arrive one after the other. The wording is this case's own and imitates no agent's interface.

const E = "\x1b[";
const dim = (text: string): string => `${E}2m${text}${E}22m`;
const bold = (text: string): string => `${E}1m${text}${E}22m`;
const ink = (code: number, text: string): string => `${E}${String(code)}m${text}${E}39m`;
export const green = (text: string): string => ink(32, text);
export const red = (text: string): string => ink(31, text);
const yellow = (text: string): string => ink(33, text);
export const cyan = (text: string): string => ink(36, text);
const step = (text: string): string => `${cyan("▸")} ${text}`;

export interface Script {
  /** There when the terminal is first seen. */
  readonly start: readonly string[];
  /** Arrive one by one while the program works; the work starts over at the end when `loop` is set. */
  readonly live: readonly string[];
  readonly loop?: true;
  /** What the program does after `live`: asks the user, or is finished. */
  readonly then: "waiting" | "done" | "done-error";
}

const STORY = "knowledge/ongoing/v1.1/stories";

export const IMPLEMENT: Script = {
  start: [
    `${dim("$")} ${bold("/rdd-implement")} ${STORY}/`,
    "  002-dead-letter-inspection",
    "",
    step("Read 03-tasks.md and the implementation log"),
    dim("  Slices 1 to 3 are complete. Next is slice 4,"),
    dim("  Requeue with a question."),
    "",
    step(`Write ${bold("src/dead-letter/requeue.ts")}`),
    green("  + export async function requeue(tx, ids, why) {"),
    green("  +   for (const batch of chunks(ids, BATCH))"),
    green("  +     moved += await tx.requeueDead(batch, why);"),
    "",
    step("Run npm test -- dead-letter/requeue"),
    `  ${green("✓")} returns a dead job with attempts reset ${dim("41 ms")}`,
    `  ${green("✓")} refuses a job that is not dead ${dim("9 ms")}`,
  ],
  live: [
    `  ${green("✓")} keeps id and priority ${dim("12 ms")}`,
    `  ${red("✗")} keeps the original error in history ${dim("18 ms")}`,
    dim("    expected 2 errors, received 1"),
    "",
    step(`Edit ${bold("src/store/errors.ts")}`),
    red("  - DELETE FROM job_errors WHERE job = $1"),
    green("  + -- the history of a requeued job stays (FR-006)"),
    "",
    step("Run npm test -- dead-letter/requeue"),
    `  ${green("✓")} returns a dead job with attempts reset ${dim("40 ms")}`,
    `  ${green("✓")} refuses a job that is not dead ${dim("8 ms")}`,
    `  ${green("✓")} keeps id and priority ${dim("11 ms")}`,
    `  ${green("✓")} keeps the original error in history ${dim("21 ms")}`,
    "",
    step("Add the question before more than one job"),
    green("  + Requeue 37 jobs of queue emails? [y/N]"),
    "",
    step("Run npm test -- cli/dead"),
    `  ${green("✓")} names the number and asks ${dim("33 ms")}`,
  ],
  loop: true,
  then: "done",
};

export const PLAN_WAITING: Script = {
  start: [
    `${dim("$")} ${bold("/rdd-plan")} ${STORY}/`,
    "  003-lease-renewal-under-load",
    "",
    step("Read 01-spec.md, claim-protocol.md, renew.ts"),
    step(`Wrote ${bold("02-plan.md")}`),
    "",
    "  Renewals get one connection of their own, and one",
    "  statement renews every lease of a worker.",
    "",
    `  A worker then needs ${bold("one more connection")}. Small`,
    "  installations may be at their limit.",
    "",
    yellow("  Do you approve the plan?"),
    "    1  Approve",
    "    2  Approve, and document the limit",
    "    3  Change something",
  ],
  live: [],
  then: "waiting",
};

export const TESTS_DONE: Script = {
  start: [
    `${green("millrace")} ${dim("main")} $ npm test`,
    "",
    ` ${green("✓")} claim/claim.test.ts ${dim("(18 tests) 412 ms")}`,
    ` ${green("✓")} claim/renew.test.ts ${dim("(11 tests) 388 ms")}`,
    ` ${green("✓")} dead-letter/list.test.ts ${dim("(9 tests) 203 ms")}`,
    ` ${green("✓")} dead-letter/show.test.ts ${dim("(7 tests) 96 ms")}`,
    ` ${green("✓")} schedule/cron.test.ts ${dim("(24 tests) 61 ms")}`,
    ` ${green("✓")} store/migrate.test.ts ${dim("(6 tests) 2.31 s")}`,
    "",
    ` ${dim("Test files")}  ${green("41 passed")} ${dim("(41)")}`,
    `      ${dim("Tests")}  ${green("386 passed")} ${dim("(386)")}`,
    `   ${dim("Duration")}  14.82 s`,
    "",
  ],
  live: [],
  then: "done",
};

const FOR: Partial<Record<CommandId, readonly string[]>> = {
  "rdd-specify": ["Read the Story's hub and two Fundamental documents", "Ask: may a batch mix several queues?"],
  "rdd-plan": ["Read 01-spec.md and the modules it touches", "Write 02-plan.md"],
  "rdd-sandbox": ["Look for the project's Sandbox root", "Make a case with one variant"],
  "rdd-tasks": ["Read 02-plan.md", "Write 03-tasks.md with 4 slices"],
  "rdd-implement": ["Read 03-tasks.md and the implementation log", "Start with the first open slice"],
  "rdd-reconcile": ["Compare the code with specification and plan", "Write 04-reconcile.md"],
  "rdd-fix": ["Look for the expected behavior in Fundamental", "Reproduce the defect"],
  "rdd-register-version": ["Read the versions there are", "Prepare the new version's hub"],
  "rdd-release-version": ["Read what the version leaves open", "Ask what happens to unfinished Stories"],
  "rdd-rename-version": ["Look for references to the old name", "Rename the folder and its hub"],
  "rdd-superstory": ["Read the Superstory's hub", "Propose the change and wait for approval"],
  "rdd-sync-superstory": ["Compare the parts table with each part's hub", "The table is up to date"],
};

/** The words of a command that the user has just sent. */
export function scriptFor(command: CommandId, prompt: string): Script {
  const shown = prompt.split("\n").flatMap((line) => line.match(/.{1,52}(\s|$)|\S+/g) ?? [""]).map((line) => line.trimEnd());
  return {
    start: [`${dim("$")} ${bold(shown[0] ?? "")}`, ...shown.slice(1).map((line) => `  ${line}`), ""],
    live: [...(FOR[command] ?? []).map(step), "", yellow("  Mock agent: nothing was changed. What next?")],
    then: "waiting",
  };
}
