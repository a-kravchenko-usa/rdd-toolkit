import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";

/**
 * Story v3.1/008, slice 5: static text checks of the compact core and of the rules that the Product Owner added with their exact words
 * (V6, V12, V13, V14; AC-003, AC-012, AC-015, AC-017 to AC-019). They run on the distributed copy, read through Core, always, and on the
 * development copy only with an explicit root named by the caller; without one that form is skipped and proves nothing.
 */

const root = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const distributed = new Map<string, string>();
for (const resource of await listMethodologyResources()) distributed.set(resource.path, new TextDecoder().decode(await readMethodologyResource(resource.path)));
let read: (file: string) => string = () => "";
const skill = (name: string, tree = ".claude"): string => read(`${tree}/skills/${name}/SKILL.md`);
const core = (): string => read("DEVELOPMENT_METHODOLOGY.md");
const once = (text: string, part: string): void => expect(text.split(part).length - 1, part.slice(0, 80)).toBe(1);
/** The text from a heading to the next heading of the same or a higher level. */
function section(text: string, heading: string): string {
  const level = /^#+/.exec(heading)?.[0].length ?? 0;
  const start = text.indexOf(`\n${heading}\n`);
  expect(start, heading).toBeGreaterThanOrEqual(0);
  const rest = text.slice(start + heading.length + 2);
  const end = rest.search(new RegExp(`^#{1,${String(level)}} `, "m"));
  return end < 0 ? rest : rest.slice(0, end);
}

const COMMANDS_HOLD_THE_DETAILS =
  "**The commands hold the details.** For each command, this document says what it is for, when it is used and its main boundaries. The detailed steps are only in the command's Skill. Before doing work that belongs to a command, read its Skill completely, also when the request names no command, and read it again after a session was resumed or its context was shortened. Reading a Skill does not start its command. If a project does not have the Skill, ordinary work continues under this document. Stop only when the detailed steps are needed: name the missing command, change nothing and do not make up the steps. With the RDD Toolkit, `rdd init --agent claude-code` or `rdd init --agent codex` adds the commands, also to a project that was initialized without them; if it reports an earlier methodology, run `rdd update` first.";
const COMPUTER_LOAD =
  "**Computer load.** Test runs never take the whole computer unless the Product Owner allows it for that run. Before the first run, check the number of processor cores and limit the test runner so that at least two stay free, or one on a computer with four or fewer. Use fewer when other work or another agent is active on the same computer. Keep the limit in the project's test configuration where the runner supports it. Never run several heavy suites at the same time, and run tests that measure time alone. Machines used only for continuous integration are exempt.";
const SEPARATE_SESSIONS =
  "**Separate sessions.** After the Product Owner has approved the parts, check whether you can start separate sessions that they can open and follow, and whether at least two parts can be prepared independently. If both are true, ask once and explicitly for permission to start one session for each part and only to coordinate from here; say what you recommend and why. The permission covers starting, coordinating and archiving these sessions; say so when you ask. Documents may be prepared in parallel, implementation stays one at a time, and every approval stays with the Product Owner: each session stops at its gates, and you bring its questions here. When a part's Reconcile is `Completed`, archive the session you started for it, once it has ended its turn, nothing in it waits for the Product Owner and all its work is in this working copy. When you continue a Superstory, do the same for sessions left from before. If you cannot archive sessions, name the finished ones to the Product Owner. Never archive a session that you did not start, and never delete one. Start these sessions in this same working copy, without separate worktrees or branches; only one of them changes code at a time. If your environment forces separate copies by default, ask in the same question for permission to switch that off for these sessions only, and change no settings of the project or the user. Record the answer with its date under `Shared Decisions` and do not ask again. When you continue a Superstory without a recorded answer, ask then. Without this possibility or permission, work through the parts one after another.";
const SHARED_WORKING_COPY =
  "Sessions that only prepare documents of different Stories may share one working copy, also with the one session that is changing code: each writes only in its own Story's folder, and shared files, new numbers and commits go through one coordinating session. The session that is changing code also writes the files its commands require; new numbers and commits still go through the coordinating session when there is one.";
const HUB_IN_A_SHARED_COPY = "In a working copy shared under §5, the coordinating session makes these changes, but the session that is changing code writes its own part's row and line and what follows from them; when there is no coordinating session, each session does so for its own part.";

const COMMANDS = [
  "rdd-fix",
  "rdd-implement",
  "rdd-migrate",
  "rdd-plan",
  "rdd-reconcile",
  "rdd-reconcile-fix",
  "rdd-reconcile-methodology",
  "rdd-register-story",
  "rdd-register-version",
  "rdd-release-version",
  "rdd-rename-version",
  "rdd-sandbox",
  "rdd-specify",
  "rdd-superstory",
  "rdd-sync-superstory",
  "rdd-tasks",
];

function defineChecks(title: string, skip: boolean, trees: readonly string[], source: (file: string) => string): void {
describe.skipIf(skip)(title, () => {
  beforeAll(() => {
    read = source;
  });

  describe("the compact core (V6)", () => {
    it("says, word for word and before its first section, that the commands hold the details", () => {
      once(core(), COMMANDS_HOLD_THE_DETAILS);
      expect(core().indexOf(COMMANDS_HOLD_THE_DETAILS)).toBeLessThan(core().indexOf("\n## 1. "));
    });

    it("has at most 60,000 characters", () => {
      expect([...core()].length).toBeLessThanOrEqual(60_000);
    });

    it("names no agent's folder, and neither do the migration rules that left it", () => {
      const rules = skill("rdd-migrate").slice(skill("rdd-migrate").indexOf("\n## 7. Existing Project Migration (Story 000)\n"));
      expect(rules.length).toBeGreaterThan(30_000);
      for (const text of [core(), rules]) for (const folder of [".claude/", ".agents/"]) expect(text).not.toContain(folder);
    });

    it("describes each of the 16 commands (AC-001)", () => {
      for (const name of COMMANDS) expect(core(), name).toContain(`/${name}\``);
    });
  });

  describe("the added rule Computer load (V12)", () => {
    it("stands once, word for word, in its section of TEST_METHODOLOGY.md, and nothing else in that file differs from 3.0.0", () => {
      const text = read("TEST_METHODOLOGY.md");
      once(text, COMPUTER_LOAD);
      expect(section(text, "### Local development and pre-push")).toContain(COMPUTER_LOAD);
      const before = text.replace(`${COMPUTER_LOAD}\n\n`, "");
      expect(createHash("sha256").update(before, "utf8").digest("hex")).toBe("899b345a5b357dbade0a4ebe37ac8f66952fb3bf95a4938356aa623e1ddd5d07");
    });
  });

  describe("the added rule Separate sessions (V13)", () => {
    it.each(trees)("stands once, word for word, as the last step of creating a Superstory in %s", (tree) => {
      const text = skill("rdd-superstory", tree);
      once(text, SEPARATE_SESSIONS);
      expect(section(text, "## 2. Create a Superstory")).toContain(`\n6. ${SEPARATE_SESSIONS}\n\nHub template`);
    });

    it("does not stand in the core", () => {
      expect(core()).not.toContain("**Separate sessions.**");
    });
  });

  describe("the added rule Shared working copy for documents (V14)", () => {
    it("stands once, word for word, directly after the rule on several builders in one repository", () => {
      once(core(), SHARED_WORKING_COPY);
      expect(section(core(), "## 5. Concurrent Development & Session Context")).toContain(
        `* When multiple builders concurrently modify the same local repository, each builder must operate in a separate Git worktree and on a separate development branch.\n* ${SHARED_WORKING_COPY}\n* Read-only agents do not require separate worktrees`,
      );
    });

    it("says once, directly after \"and the version's row.\", who writes the Superstory hub in a shared working copy", () => {
      once(core(), HUB_IN_A_SHARED_COPY);
      expect(section(core(), "### Superstories")).toContain(`and the version's row. ${HUB_IN_A_SHARED_COPY} A stage command`);
    });

    it("says that a Superstory also works in one chat, in place of the former sentence", () => {
      once(core(), "A Superstory also works sequentially in one chat.");
      expect(core()).not.toContain("All of it works sequentially in one chat");
    });
  });
});
}

defineChecks("the distributed copy", false, [".claude"], (file) => distributed.get(file) ?? "");
defineChecks("the development copy", root === undefined, [".claude", ".agents"], (file) => readFileSync(path.join(root as string, file), "utf8"));
