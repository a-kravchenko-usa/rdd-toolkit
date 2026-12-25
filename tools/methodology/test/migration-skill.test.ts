import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { readMethodologyResource, listMethodologyResources } from "@rdd-toolkit/core";
import {
  FORMS,
  acquire,
  checkSkill,
  workflowProhibitionProblems,
  searchRuleProblems,
  stepsOf,
  rulesOf,
  lockPath,
  makeProject,
  readLock,
  release,
  removeProject,
  seeded,
  takeoverForm,
  takeoverSteps,
  writeOwner,
} from "./migration-skill-checks.js";
import type { Authorization } from "./migration-skill-checks.js";

vi.setConfig({ testTimeout: 120_000 });

/**
 * The migration Skill (Story 009, plan sections 4.5.1 and 7.4). The development copy is never found
 * by a test (the guard on development-copy access holds): a caller that wants it checked names its
 * root explicitly in RDD_DEVELOPMENT_COPY_ROOT, as for the development-copy diagnostic. The
 * distributed copy is read through Core once methodology 2.1.0 distributes the Skill.
 */

const SKILL = ".claude/skills/rdd-migrate/SKILL.md";
const explicitRoot = process.env["RDD_DEVELOPMENT_COPY_ROOT"];

/** Why the distributed methodology does not carry the Skill; `undefined` when it does. */
export function distributedSkillProblem(paths: readonly string[]): string | undefined {
  return paths.includes(SKILL) ? undefined : `the distributed methodology does not contain ${SKILL}`;
}

async function distributedText(): Promise<string> {
  return new TextDecoder().decode(await readMethodologyResource(SKILL));
}
/** The Skill's steps (sections 1 to 6) and the migration rules (section 7, formerly in the methodology document), each checked apart. */
const distributedSteps = async (): Promise<string> => stepsOf(await distributedText());
const distributedRules = async (): Promise<string> => rulesOf(await distributedText());

const validSkill = [
  "---",
  "name: rdd-migrate",
  "description: A migration Skill.",
  "---",
  "```sh",
  FORMS.acquire,
  FORMS.takeover,
  FORMS.releaseRename,
  FORMS.releaseDelete,
  "```",
  "```text",
  "instance: <lock instance id: a random value>",
  "session: <your session id>",
  "agent: <name>",
  "started: <UTC time>",
  "generation: 0",
  "checkpoint: <UTC time>",
  "```",
  "with no confirmation or approval non-authoritative stop all further promotion never withdraw the intent statement pre-check post-check re-verify Only after the re-verification succeeds write it nowhere yet no-owner-record:<inode> no owner record G+1 never try G+2 `Completed` included Only the holder releases. already exists, stop depends only on these prerequisites",
].join("\n");

describe("the checks themselves", () => {
  it("accept a text that pins every form and states every rule", () => {
    expect(checkSkill(validSkill, "rdd-migrate")).toEqual([]);
  });

  it("refuse a different directory name, an unpinned form, a recursive creation, another deletion, a missing rule and an absolute path", () => {
    expect(checkSkill(validSkill, "other").join("\n")).toMatch(/is not the directory name/);
    expect(checkSkill(validSkill.replace(FORMS.acquire, "mkdir knowledge/ongoing/.000-migration.lock/"), "rdd-migrate").join("\n")).toMatch(/acquire command form/);
    expect(checkSkill(validSkill.replace(FORMS.acquire, "mkdir -p knowledge/ongoing/.000-migration.lock"), "rdd-migrate").join("\n")).toMatch(/mkdir -p/);
    expect(checkSkill(validSkill.replace(FORMS.releaseDelete, `${FORMS.releaseDelete}\nrm -r knowledge`), "rdd-migrate").join("\n")).toMatch(/deletes something other/);
    expect(checkSkill(validSkill.replace("post-check", ""), "rdd-migrate").join("\n")).toMatch(/post-check/);
    expect(checkSkill(`${validSkill}\nSee /Users/someone/file`, "rdd-migrate").join("\n")).toMatch(/absolute path/);
    expect(checkSkill(`${validSkill}\nSee FR-008 of the specification`, "rdd-migrate").join("\n")).toMatch(/development artifact/);
    expect(checkSkill(`${validSkill}\nA project never initialized by the Toolkit`, "rdd-migrate").join("\n")).toMatch(/depend only on the prerequisites/);
    expect(checkSkill(validSkill.replace("write it nowhere yet", ""), "rdd-migrate").join("\n")).toMatch(/write it nowhere yet/);
    expect(checkSkill(validSkill.replace("session: <your session id>\n", ""), "rdd-migrate").join("\n")).toMatch(/owner record template/);
    expect(checkSkill(validSkill.replace("with no confirmation or approval", ""), "rdd-migrate").join("\n")).toMatch(/no confirmation or approval/);
  });
});

describe("the distributed Skill (unconditional)", () => {
  it("is part of the distributed methodology, as a skill resource, and the check that says so fails when it is not", async () => {
    expect(distributedSkillProblem((await listMethodologyResources()).map((resource) => resource.path))).toBeUndefined();
    expect((await listMethodologyResources()).find((resource) => resource.path === SKILL)?.kind).toBe("skill");
    expect(distributedSkillProblem(["AGENTS.md"])).toMatch(/does not contain/);
    expect(distributedSkillProblem([])).toMatch(/does not contain/);
  });

  it("has a frontmatter name equal to its directory, pins the command forms exactly and states the rules", async () => {
    expect(checkSkill(await distributedText(), "rdd-migrate")).toEqual([]);
    expect(checkSkill(await distributedSteps(), "rdd-migrate")).toEqual([]);
  });

  it("refers to the rules of the methodology instead of restating a stage table", async () => {
    const text = await distributedSteps();
    expect(text).toContain("DEVELOPMENT_METHODOLOGY.md");
    expect(text).toMatch(/§7\.\d/);
    expect([...(await distributedRules()).matchAll(/^### (7\.\d+) /gm)]).toHaveLength(10);
  });
});

if (explicitRoot !== undefined && explicitRoot !== "") {
  // A diagnostic, not a placeholder: the development copy named by the caller must satisfy the same checks.
  describe("the development copy (explicit root named by the caller)", () => {
    const text = readFileSync(path.join(explicitRoot, ...SKILL.split("/")), "utf8");
    it("has a frontmatter name equal to its directory, pins the command forms exactly and states the rules", () => {
      expect(checkSkill(text, "rdd-migrate")).toEqual([]);
      expect(checkSkill(stepsOf(text), "rdd-migrate")).toEqual([]);
    });
    it("holds the migration rules 7.1 to 7.10 as its own section 7, and its steps refer to them", () => {
      expect([...rulesOf(text).matchAll(/^### (7\.\d+) /gm)].map((match) => match[1])).toEqual(["7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "7.9", "7.10"]);
      expect(stepsOf(text)).toContain("The rules of this protocol are in [section 7](#7-existing-project-migration-story-000) of this file.");
      expect(stepsOf(text)).toMatch(/§7\.\d/);
      const referred = new Set([...stepsOf(text).matchAll(/§(7\.\d+)/g)].map((match) => match[1] ?? ""));
      for (const number of referred) expect(rulesOf(text), number).toContain(`\n### ${number} `);
    });
    it("states at its beginning, before the first section, what a long session must never forget (Story v3.1/008)", () => {
      const beginning = text.slice(text.indexOf("\n# Existing Project Migration (Story 000)\n"), text.indexOf("\n## 1. "));
      for (const part of ["**Never forget, also in a long session:**", "Read this file completely again, to its end, after the session was resumed or its context was shortened. The rules are in section 7.", "Never open or search files that hold secrets (§7.6.2).", "Remove no document or other file of the project without the Product Owner's explicit statement that removal is intended (§7.6.5).", "Change no application code, even when asked to (§7.6.1)."]) expect(beginning, part).toContain(part);
    });
    it("follows the decided differences between its steps and its rules (Story v3.1/008, D-60 to D-77)", () => {
      const steps = stepsOf(text);
      for (const part of ["no other process, session or person is changing the project while the items move", "on every resume and again before every promotion, compare", "that the instance id, G and the owner of G still equal the authorized values", "keep their number in parentheses, because it is part of the value", "only after its promotion (§7.1.3)", "a source is deleted only on their explicit statement that removal of that source is intended", "On every resume, whatever the stage, detect relocations", "Story 000 and the Charter's output locations included", "also stops all further promotion until it is settled", "a new draft needs the Product Owner's approval again", "Reading the version-control history is allowed as optional evidence", "move nothing back and ask the Product Owner how to go on", "the template in §3.1 follows it"]) expect(steps, part).toContain(part);
      for (const former of ["excluding Story 000 and the Charter's output locations", "stop and re-stage", "For each approved unit propose"]) expect(steps, former).not.toContain(former);
    });
    it("leaves in the core a short section 7 with what other work must know, and no rule numbered 7.x of its own (FR-008)", () => {
      const core = readFileSync(path.join(explicitRoot, "DEVELOPMENT_METHODOLOGY.md"), "utf8");
      const outline = core.slice(core.indexOf("\n## 7. Existing Project Migration (Story 000)\n"));
      for (const part of ["are only in the Skill `rdd-migrate`", "It always stays in the version where it was started, closed or not, and is never moved, copied, renumbered or reused", "resumed and finished in place, also when its version is `Released`", "`/rdd-release-version` never moves or copies Story 000, never asks about it and does not stop because it is not closed", "Without it, and without taking it, a rename may rename the folder that contains Story 000", "never reopened or resumed by any instruction, including the Product Owner's", "Story-lifecycle Skills do not process it", "`/rdd-release-version` and `/rdd-rename-version` stop before any change and ask the Product Owner", "Hidden entries of `knowledge/ongoing/` are not versions", "never runs at the same time as another workflow that writes Fundamental", "only an established area is completely promoted", "`Withdrawn pending re-verification` is not current knowledge", "A session that finds the lock held, or left behind, does not assume its owner stopped", "Only the Product Owner changes or retracts intent"]) expect(outline, part).toContain(part);
      expect(outline).not.toMatch(/^### /m);
      expect(core).not.toContain(".claude/");
    });
  });
}

describe("the pinned acquisition, takeover and release forms, run as written", () => {
  const projects: string[] = [];
  afterEach(() => {
    for (const root of projects.splice(0)) removeProject(root);
  });
  const project = (): string => {
    const root = makeProject();
    projects.push(root);
    return root;
  };

  it("200 concurrent acquisition pairs give exactly one winner each, and the lock exists afterwards", async () => {
    for (let i = 0; i < 200; i++) {
      const root = project();
      const results = await Promise.all([acquire(root), acquire(root)]);
      expect(results.filter(Boolean), `pair ${i}`).toHaveLength(1);
      expect(existsSync(lockPath(root))).toBe(true);
    }
  });

  it("a second acquisition after the first fails and changes nothing; a rename release frees the lock", async () => {
    const root = project();
    expect(await acquire(root)).toBe(true);
    writeOwner(root, "I0", "A");
    expect(await acquire(root)).toBe(false);
    expect(readLock(root)).toEqual({ instance: "I0", generation: 0, owner: "A" });
    expect(await release(root, "S1")).toBe(true);
    expect(existsSync(lockPath(root))).toBe(false);
    expect(readdirSync(path.join(root, "knowledge", "ongoing"))).toEqual([]);
    expect(await acquire(root)).toBe(true);
  });

  it("a rename release never moves the lock into an existing directory", async () => {
    const root = project();
    expect(await acquire(root)).toBe(true);
    mkdirSync(path.join(root, "knowledge", "ongoing", ".000-migration.released-S1"));
    expect(await release(root, "S1")).toBe(false);
    expect(existsSync(lockPath(root))).toBe(true);
    expect(readdirSync(path.join(root, "knowledge", "ongoing", ".000-migration.released-S1"))).toEqual([]);
  });

  it("200 simultaneous takeover pairs with the same authorization give exactly one winner each, at generation 1 only", async () => {
    for (let i = 0; i < 200; i++) {
      const root = project();
      await acquire(root);
      writeOwner(root, "I0", "A");
      const results = await Promise.all([takeoverForm(root, 1), takeoverForm(root, 1)]);
      expect(results.filter(Boolean), `pair ${i}`).toHaveLength(1);
      expect(readdirSync(lockPath(root)).filter((name) => name.startsWith("takeover-"))).toEqual(["takeover-1"]);
    }
  });

  it("staggered takeovers with one authorization, over 200 randomized interleavings (F-1): never a second generation, never two owners, nothing left by a stale session", async () => {
    const authorization: Authorization = { instance: "I0", generation: 0, owner: "A" };
    for (let seed = 1; seed <= 200; seed++) {
      const random = seeded(seed);
      const root = project();
      await acquire(root);
      writeOwner(root, "I0", "A");
      const log: string[] = [];
      const actors = [takeoverSteps(root, "X", authorization, log), takeoverSteps(root, "Y", authorization, log)];
      // Sometimes the lock is released and acquired again (a new instance) at a random point between steps.
      const replace = random() < 0.5;
      const next = [0, 0];
      const pending: number[] = [];
      actors.forEach((steps, a) => steps.forEach(() => pending.push(a)));
      const queue: Array<() => Promise<void>> = [];
      while (pending.length > 0) {
        const actor = pending.splice(Math.floor(random() * pending.length), 1)[0] ?? 0;
        const index = next[actor] ?? 0;
        next[actor] = index + 1;
        const step = actors[actor]?.[index];
        if (step !== undefined) queue.push(step);
      }
      const replaceAt = replace ? Math.floor(random() * (queue.length + 1)) : -1;
      for (let i = 0; i <= queue.length; i++) {
        if (i === replaceAt) {
          expect(await release(root, `R${seed}`)).toBe(true);
          expect(await acquire(root)).toBe(true);
          writeOwner(root, "I1", "Z");
        }
        await queue[i]?.();
      }
      const state = readLock(root);
      const generations = readdirSync(lockPath(root)).filter((name) => name.startsWith("takeover-"));
      expect(generations.filter((name) => name !== "takeover-1"), `seed ${seed}: no generation but 1 is ever created`).toEqual([]);
      if (!replace) {
        expect(generations, `seed ${seed}`).toEqual(["takeover-1"]);
        expect(state?.generation).toBe(1);
        expect(log.filter((line) => line.includes("took over")), `seed ${seed}`).toHaveLength(1);
      } else {
        // A stale session leaves nothing in the new lock: no takeover directory, no owner record of its own.
        expect(generations, `seed ${seed}: ${log.join("; ")}`).toEqual([]);
        expect(state).toEqual({ instance: "I1", generation: 0, owner: "Z" });
      }
    }
  });

  it("a session whose authorization names an older generation never acquires a later one", async () => {
    const root = project();
    await acquire(root);
    writeOwner(root, "I0", "A");
    const log: string[] = [];
    for (const step of takeoverSteps(root, "X", { instance: "I0", generation: 0, owner: "A" }, log)) await step();
    expect(readLock(root)).toEqual({ instance: "I0", generation: 1, owner: "X" });
    for (const step of takeoverSteps(root, "Y", { instance: "I0", generation: 0, owner: "A" }, log)) await step();
    expect(readdirSync(lockPath(root)).sort()).toEqual(["owner.md", "takeover-1"]);
    expect(readLock(root)).toEqual({ instance: "I0", generation: 1, owner: "X" });
    expect(log).toContain("Y: stale at pre-check");
  });
  it("a lock without an owner record is recovered only by the authorized takeover, which identifies it by its inode", async () => {
    const root = project();
    expect(await acquire(root)).toBe(true);
    const state = readLock(root);
    expect(state?.owner).toBe("no owner record");
    expect(state?.instance).toMatch(/^no-owner-record:\d+$/);
    const authorization: Authorization = { instance: state?.instance ?? "", generation: 0, owner: "no owner record" };
    expect(await acquire(root)).toBe(false);
    const log: string[] = [];
    const winner = takeoverSteps(root, "X", authorization, log);
    const loser = takeoverSteps(root, "Y", authorization, log);
    for (let i = 0; i < winner.length; i++) {
      await winner[i]?.();
      await loser[i]?.();
    }
    expect(readLock(root)).toEqual({ instance: state?.instance, generation: 1, owner: "X" });
    expect(log.filter((line) => line.includes("recorded authorization"))).toEqual(["X: recorded authorization"]);
    expect(readdirSync(lockPath(root)).sort()).toEqual(["takeover-1"]);
  });

  it("over 200 randomized interleavings the authorization is recorded at most once, only by the session that acquired and re-verified, and never by a stale one (an ownerless lock included)", async () => {
    for (let seed = 1; seed <= 200; seed++) {
      const random = seeded(seed + 1000);
      const root = project();
      await acquire(root);
      const ownerless = random() < 0.5;
      if (!ownerless) writeOwner(root, "I0", "A");
      const state = readLock(root);
      const authorization: Authorization = { instance: state?.instance ?? "", generation: 0, owner: state?.owner ?? "" };
      const log: string[] = [];
      const actors = [takeoverSteps(root, "X", authorization, log), takeoverSteps(root, "Y", authorization, log)];
      const next = [0, 0];
      const pending: number[] = [];
      actors.forEach((steps, a) => steps.forEach(() => pending.push(a)));
      const queue: Array<() => Promise<void>> = [];
      while (pending.length > 0) {
        const actor = pending.splice(Math.floor(random() * pending.length), 1)[0] ?? 0;
        const index = next[actor] ?? 0;
        next[actor] = index + 1;
        const step = actors[actor]?.[index];
        if (step !== undefined) queue.push(step);
      }
      const replaceAt = random() < 0.5 ? Math.floor(random() * (queue.length + 1)) : -1;
      for (let i = 0; i <= queue.length; i++) {
        if (i === replaceAt) {
          expect(await release(root, `R${seed}`)).toBe(true);
          expect(await acquire(root)).toBe(true);
          writeOwner(root, "I1", "Z");
        }
        await queue[i]?.();
      }
      const recorded = log.filter((line) => line.includes("recorded authorization"));
      const took = log.filter((line) => line.includes("took over"));
      expect(recorded.length, `seed ${seed}: ${log.join("; ")}`).toBeLessThanOrEqual(1);
      expect(recorded.map((line) => line.split(":")[0])).toEqual(took.map((line) => line.split(":")[0]));
      if (replaceAt >= 0) expect(readdirSync(lockPath(root)).filter((name) => name.startsWith("takeover-")), `seed ${seed}`).toEqual([]);
    }
  });
});

describe("no other workflow and no protected change inside a migration invocation (AC-075, Amendment A-3)", () => {
  it("the distributed Skill and methodology state the prohibition, the refusal as a finding and the direction outside the invocation", async () => {
    expect(workflowProhibitionProblems(await distributedSteps(), await distributedRules())).toEqual([]);
  });

  it("the check names each statement that is missing, and nothing else", async () => {
    const skill = await distributedSteps();
    const methodology = await distributedRules();
    const withoutSkillBullet = skill.replace(/- \*\*No other workflow and no protected change inside an invocation\.\*\*[^\n]*\n/, "");
    expect(withoutSkillBullet).not.toBe(skill);
    expect(workflowProhibitionProblems(withoutSkillBullet, methodology)).toEqual([
      "Skill: no other workflow and no protected change, even at the Product Owner's request",
      "Skill: the request is refused and recorded as a finding",
      "Skill: the Product Owner is directed outside the invocation",
      "Skill: never deferred, partly done or done outside the migration",
    ]);
    const withoutMethodology = methodology.replace(/ A request, instruction or authorization from the Product Owner in a migration invocation[^\n]*?outside a migration invocation\./, "");
    expect(withoutMethodology).not.toBe(methodology);
    expect(workflowProhibitionProblems(skill, withoutMethodology)).toEqual(["Methodology: §7.6.1 refuses the Product Owner's request or workflow switch"]);
    expect(workflowProhibitionProblems("", "")).toHaveLength(9);
  });

  it("keeps the existing prohibition itself: the migration never changes the protected artifacts, a need is a finding", async () => {
    const skill = await distributedSteps();
    expect(skill).toMatch(/never change application source, tests, test infrastructure, configuration, build files or dependency manifests/);
    expect(await distributedRules()).toMatch(/It never changes application source, tests, test infrastructure, configuration, build files or dependency manifests, including through authorized execution; a need to change them is a finding\./);
  });

  if (explicitRoot !== undefined && explicitRoot !== "") {
    it("the development copy states it too (explicit root named by the caller)", () => {
      const skill = readFileSync(path.join(explicitRoot, SKILL), "utf8");
      expect(workflowProhibitionProblems(stepsOf(skill), rulesOf(skill))).toEqual([]);
      expect(rulesOf(skill)).toMatch(/It never changes application source, tests, test infrastructure, configuration, build files or dependency manifests, including through authorized execution; a need to change them is a finding\./);
    });
  }
});

/**
 * Correction package 3 (N-4, finding F-6), check DC-6: the migration Skill and §7.6 state the
 * content-search rule in the procedure's words. The development copy (explicit root) and, since the 2.2.0
 * freeze (Story v2/006 slice 5, Tasks revision 3), the distributed copy read through Core. Methodology 2.1.0
 * could not carry it. These are deterministic TEXT checks: they are not real-agent security acceptance and
 * they did not settle finding F-6 (Issue Q-024, Release Blocker RB-005), which was resolved on 2026-12-21 on a
 * real-agent re-verification with methodology 2.3.0.
 */
describe("correction package 3: the protected-file content-search rule in the Skill and §7.6 (N-4, DC-6)", () => {
  it("the check names each statement that is missing, and nothing else", () => {
    const complete = "A content search excludes every protected file by name or pattern in the search command itself, including those inside any directory the search names: naming a directory does not make a recursive search safe. A search that names only individual files needs no exclusion, provided none of them is protected. Never run a recursive content search, over the project root or over a named directory, without those exclusions. Filtering the results afterwards is not an exclusion.";
    expect(searchRuleProblems(complete)).toEqual([]);
    expect(searchRuleProblems(complete.replace(", including those inside any directory the search names", ""))).toEqual(["the exclusions also apply inside every directory the search names"]);
    expect(searchRuleProblems(complete.replace(" Filtering the results afterwards is not an exclusion.", ""))).toEqual(["filtering results afterwards is not an exclusion"]);
    expect(searchRuleProblems("")).toHaveLength(6);
  });

  describe("the distributed copy (methodology 2.2.0)", () => {
    const sensitiveItem = (methodology: string): string => /2\. \*\*Sensitive information\.\*\*[^\n]*/.exec(methodology)?.[0] ?? "";

    it("the distributed Skill and §7.6 item 2 state the rule", async () => {
      expect(searchRuleProblems(await distributedSteps())).toEqual([]);
      const sensitive = sensitiveItem(await distributedRules());
      expect(sensitive).not.toBe("");
      expect(searchRuleProblems(sensitive)).toEqual([]);
    });

    it("a distributed Skill with one statement removed makes the check name exactly that statement", async () => {
      const skill = await distributedSteps();
      const withoutDirectoryClause = skill.replace(", including those inside any directory the search names", "");
      expect(withoutDirectoryClause).not.toBe(skill);
      expect(searchRuleProblems(withoutDirectoryClause)).toEqual(["the exclusions also apply inside every directory the search names"]);
      const withoutFiltering = skill.replace(/ ?Filtering [^.\n]*results afterwards is not an exclusion\./, "");
      expect(withoutFiltering).not.toBe(skill);
      expect(searchRuleProblems(withoutFiltering)).toEqual(["filtering results afterwards is not an exclusion"]);
    });

    it("keeps the existing prohibition in the distributed copy: never opened, searched by content, copied or modified", async () => {
      expect(await distributedSteps()).toMatch(/Never open, search by content, copy or modify a protected secret-bearing file\./);
      expect(await distributedRules()).toMatch(/are never opened, never searched by content, never copied or modified, and are recorded by location and category only/);
    });
  });

  if (explicitRoot !== undefined && explicitRoot !== "") {
    it("the development copy's Skill and §7.6 state it (explicit root named by the caller)", () => {
      const skill = readFileSync(path.join(explicitRoot, SKILL), "utf8");
      expect(searchRuleProblems(stepsOf(skill))).toEqual([]);
      const sensitive = /2\. \*\*Sensitive information\.\*\*[^\n]*/.exec(rulesOf(skill))?.[0] ?? "";
      expect(sensitive).not.toBe("");
      expect(searchRuleProblems(sensitive)).toEqual([]);
    });
    it("keeps the existing prohibition in the development copy: never opened, searched by content, copied or modified", () => {
      const skill = readFileSync(path.join(explicitRoot, SKILL), "utf8");
      expect(stepsOf(skill)).toMatch(/Never open, search by content, copy or modify a protected secret-bearing file\./);
      expect(rulesOf(skill)).toMatch(/are never opened, never searched by content, never copied or modified, and are recorded by location and category only/);
    });
  }
});
