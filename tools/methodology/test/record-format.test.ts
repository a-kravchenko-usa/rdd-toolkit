import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { BEGIN, END, formatBlock, readProcedure } from "./record-format-docs.js";
import { rulesOf, searchRuleProblems } from "./migration-skill-checks.js";

/**
 * Story 009, plan section 4.5.10 item 8 and risk T-4: the preparation record's format appears in two
 * texts, the methodology (installed with it) and the bootstrap procedure (used before installation).
 * Their delimited blocks must be byte-identical. Since Story v3.1/008 the methodology's text of it is in
 * section 7.10 of the Skill `rdd-migrate`, in the development and in the distributed copy. The development copy is read only from an explicit
 * root named by the caller; the distributed copy is read through Core once it carries the block.
 */

const explicitRoot = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const METHODOLOGY = "DEVELOPMENT_METHODOLOGY.md";
const MIGRATE = ".claude/skills/rdd-migrate/SKILL.md";

/** Why the methodology text does not carry the format block; `undefined` when it does. */
export function blockProblem(text: string | undefined): string | undefined {
  return text !== undefined && formatBlock(text) !== undefined ? undefined : "the methodology does not carry the preparation-record format block";
}

async function distributedMethodology(): Promise<string | undefined> {
  if (!(await listMethodologyResources()).some((resource) => resource.path === MIGRATE)) return undefined;
  return rulesOf(new TextDecoder().decode(await readMethodologyResource(MIGRATE)));
}

describe("the block extraction", () => {
  it("returns the block with its markers, and refuses a missing, reversed or doubled marker", () => {
    expect(formatBlock(`a\n${BEGIN}\nx\n${END}\nb`)).toBe(`${BEGIN}\nx\n${END}`);
    expect(formatBlock("no markers")).toBeUndefined();
    expect(formatBlock(`${END}\n${BEGIN}`)).toBeUndefined();
    expect(formatBlock(`${BEGIN}\n${BEGIN}\n${END}`)).toBeUndefined();
  });
});

describe("the format block states the relocation and reversal safety contract", () => {
  const block = formatBlock(readProcedure()) ?? "";
  it("rechecks the source digest and the absence of the destination immediately before each move and each reversal step", () => {
    expect(block).toMatch(/Immediately before the `mv`, \(1\) recompute the source's digest/);
    // Issue Q-070: separate commands are allowed, but nothing may happen between the checks and the move
    expect(block).toContain("The checks and the `mv` may be separate commands if nothing else happens between them; if anything does, repeat the checks. The verification after the move is always required.");
    expect(block).not.toContain("in the same step");
    expect(block).toMatch(/\(2\) confirm that the destination does not exist/);
    expect(block).toMatch(/applies the safety contract to each step/);
  });
  it("does not claim that a plain mv prevents an overwrite", () => {
    expect(block).toMatch(/A plain `mv` does \*\*not\*\* guarantee that it will not overwrite/);
    expect(block).not.toMatch(/nothing is overwritten/);
  });
  it("requires coordination against concurrent writers and documents the residual check-to-move race", () => {
    expect(block).toMatch(/requires coordination against concurrent writers/);
    expect(block).toMatch(/no other process, session or person is changing the project/);
    expect(block).toMatch(/Residual race, documented and not closed/);
  });
});

describe("the format block states the correction package B-2/1 (F-1 category e, F-2 persisted confirmations)", () => {
  const block = formatBlock(readProcedure()) ?? "";
  it("defines category e as a legacy agent instruction file relocated only on the Product Owner's explicit request by name, never required", () => {
    expect(block).toMatch(/or `e` \(a legacy agent instruction file, link or folder that blocks nothing and is relocated only because the Product Owner explicitly asked for it, naming it\)/);
    expect(block).toMatch(/\*\*Category `e` is never required\.\*\*/);
    expect(block).toMatch(/its absence, decline or withdrawal never affects whether the project is ready/);
    expect(block).toMatch(/Everything else in this format applies to it unchanged: the digest, the destination, the approval by name, the write-ahead row, the safety contract, the invalidation rule and reversal/);
  });
  it("persists the coordination confirmation with its scope and session identity, one row per session", () => {
    expect(block).toMatch(/followed by the three tables below/);
    expect(block).toMatch(/`## Confirmations`\n\n\| ID \| Scope \| Session \| Confirmation \| Date \|/);
    expect(block).toMatch(/`Scope` is `relocation` \(the moves of the approved rows\) or `reversal` \(the steps of a reversal\)/);
    expect(block).toMatch(/`Session` identifies the session that received the confirmation/);
    expect(block).toMatch(/A session identity is new for every session and is never reused for another one/);
  });
  it("requires a renewed confirmation, in the session's own conversation, before a relocation or a reversal step of a fresh session", () => {
    expect(block).toMatch(/A confirmation belongs to the session that received it/);
    expect(block).toMatch(/A fresh session, including one that resumes from this record, never relies on the row of another session: before its first relocation or reversal step it asks again and writes a new row/);
    expect(block).toMatch(/only after the reversing session has received and recorded its own confirmation of scope `reversal`/);
    expect(block).toMatch(/ask for a new coordination confirmation before moving or reversing anything in this session/);
  });
  it("keeps the authorization rules: a late addition needs its own renewed approval and a new ID, and changes no existing row", () => {
    expect(block).toMatch(/An item that would be \*\*added\*\* to the approved set after its rows exist \(a category `e` request included\) changes no existing row/);
    expect(block).toMatch(/new row with a new ID, written after the Product Owner's renewed approval of it by name and before it moves/);
  });
});

describe("the procedure states what `rdd adopt` does and does not do (F-3)", () => {
  const procedure = readProcedure();
  it("names the actual capabilities of adoption and does not imply that it installs Skills or adds an integration", () => {
    expect(procedure).toMatch(/With `--confirm` it writes only `\.rdd\/manifest\.json`/);
    expect(procedure).toMatch(/Adoption \*\*installs and creates nothing\*\*: it does not install the missing Skills \(including `\/rdd-migrate`\), does not create `CLAUDE\.md`, `knowledge\/` or any other file, and does not add integration files/);
    expect(procedure).toMatch(/`rdd update` reports the project as up to date and installs nothing/);
    expect(procedure).toMatch(/the hand-over of section 6 \(`rdd init`\) does not apply to an adopted project/);
    expect(procedure).toMatch(/Without `--agent` no integration is recorded at all; it can be added later in the same way/);
    expect(procedure).toMatch(/It applies only when the manifest records the methodology version this Toolkit bundles/);
    expect(procedure).not.toMatch(/cannot be added to an initialized project/);
    expect(procedure).not.toMatch(/`rdd adopt`[^.\n]*\b(installs|adds|provides) the Skills/);
  });
  it("preserves the other routes and the minimum-relocation statement", () => {
    expect(procedure).toMatch(/\| A valid manifest \*\*without\*\* the `claude-code` integration \| Nothing is relocated\. The integration can be added with `rdd init --agent claude-code`/);
    expect(procedure).toMatch(/A legacy agent instruction file moves only when you explicitly ask for it, naming it \(category e\)/);
  });
});

describe("the migration Skill records its isolation confirmation in the same table", () => {
  it("asks for the confirmation again in every new session and records it as a Confirmations row before the first item is planned", async () => {
    const skill = new TextDecoder().decode(await readMethodologyResource(".claude/skills/rdd-migrate/SKILL.md"));
    expect(skill).toMatch(/which you ask for again in every new session and record as a row of the record's `Confirmations` table with scope `relocation` before the first item is set `planned` \(§7\.10\)/);
  });
});

describe("the preparation-record format is one text in two places (unconditional for the distributed copy)", () => {
  it("the distributed methodology carries the block, and the check that says so fails when it does not", async () => {
    expect(blockProblem(await distributedMethodology())).toBeUndefined();
    expect(blockProblem(undefined)).toMatch(/does not carry/);
    expect(blockProblem("# a methodology without the block")).toMatch(/does not carry/);
    expect(new TextDecoder().decode(await readMethodologyResource(METHODOLOGY))).not.toContain("rdd-preparation-record-format");
  });

  it("the block in the distributed methodology is byte-identical to the block in the bootstrap procedure", async () => {
    const inMethodology = formatBlock((await distributedMethodology()) ?? "");
    const inProcedure = formatBlock(readProcedure());
    expect(inMethodology).toBeDefined();
    expect(inProcedure).toBeDefined();
    expect(Buffer.from(inMethodology ?? "").equals(Buffer.from(inProcedure ?? "x"))).toBe(true);
  });
});

if (explicitRoot !== undefined && explicitRoot !== "") {
  describe("the development copy (explicit root named by the caller)", () => {
    it("the block in the development copy is byte-identical to the block in the bootstrap procedure", () => {
      const inDevelopment = formatBlock(rulesOf(readFileSync(path.join(explicitRoot, MIGRATE), "utf8")));
      const inProcedure = formatBlock(readProcedure());
      expect(inDevelopment).toBeDefined();
      expect(Buffer.from(inDevelopment ?? "").equals(Buffer.from(inProcedure ?? "x"))).toBe(true);
    });
    it("the core no longer carries a block of its own, so the format stands in exactly these two texts", () => {
      expect(readFileSync(path.join(explicitRoot, METHODOLOGY), "utf8")).not.toContain("rdd-preparation-record-format");
    });
  });
}

/**
 * Correction package 3 (N-1, N-2, N-4 with finding F-6), checks DC-1 and DC-3 to DC-5. The procedure
 * is read from the repository; §7.6's protected-file list is read from the distributed copy and,
 * when the caller names it, from the development copy.
 */
describe("correction package 3: the first state of a late relocation row (N-1, DC-1)", () => {
  const procedure = readProcedure();
  it("the format block writes a late row in state approved and sets it planned only immediately before its own move", () => {
    const block = formatBlock(procedure) ?? "";
    expect(block).toMatch(/new row with a new ID, written after the Product Owner's renewed approval of it by name and before it moves\. That row is written in state `approved`, as every row of the approved set is, and it is set `planned` only later, immediately before its own move; a late row never starts in `planned` or any later state\./);
  });
  it("the procedure's working paragraph says the same", () => {
    expect(procedure).toMatch(/An item added after the rows exist is written first as a new row in state `approved`, and is set `planned` only immediately before its own move\./);
  });
});

describe("correction package 3: the Product Owner authorizes rdd update --confirm (N-2, DC-3)", () => {
  const procedure = readProcedure();
  const row = procedure.split("\n").find((line) => line.startsWith("| A valid Toolkit manifest that records the `claude-code` integration, methodology earlier than the bundled one |")) ?? "";
  it("previews, presents and confirms only after explicit authorization in the session, and stops without it", () => {
    expect(row).toMatch(/Run `rdd update` without `--confirm` \(a preview that changes nothing\) and present its report to the Product Owner\./);
    expect(row).toMatch(/Run `rdd update --confirm <plan identifier>`, with the identifier exactly as printed, only after the Product Owner explicitly authorizes it in this session; without that authorization, stop\./);
    expect(row).toMatch(/The migration Skill arrives with the update\./);
  });
  it("no longer tells the agent to confirm the update on its own", () => {
    expect(procedure).not.toMatch(/preview, then `--confirm <plan identifier>` as printed/);
  });
});

describe("correction package 3: protected-file search safeguards (N-4, F-6, DC-4)", () => {
  const procedure = readProcedure();
  const procedureNeeds: Array<[string, RegExp]> = [
    ["protected files throughout the procedure", /\*\*Protected files, throughout this procedure\.\*\* A file that may hold a secret is protected/],
    ["unsure means protected, and ask", /when unsure whether a file is one, treat it as protected and ask/],
    ["never opened, printed, loaded or searched, in any step", /Never open it, print it, load it into the conversation or search it by content, in the survey or in any later step\./],
    ["every content search follows the rule, the reference check included", /\*\*Content searches\.\*\* Every search of file contents, including the reference check of section 4, excludes every protected file/],
    ["the reference check points to section 1", /the reference check \(what builds, tooling or other agents read it, found only with content searches that follow section 1\)/],
    ["filtering afterwards has already read the files", /Filtering protected files out of the results afterwards is not an exclusion: the search has already read them\./],
  ];
  const procedureProblems = (text: string): string[] => [
    ...procedureNeeds.filter(([, pattern]) => !pattern.test(text)).map(([what]) => what),
    ...searchRuleProblems(text),
  ];

  it("the procedure states every statement of the rule", () => {
    expect(procedureProblems(procedure)).toEqual([]);
  });
  it("the check names exactly the statement that is removed", () => {
    const withoutDirectoryRule = procedure.replace(" naming a directory does not make a recursive search safe.", "");
    expect(withoutDirectoryRule).not.toBe(procedure);
    expect(procedureProblems(withoutDirectoryRule)).toEqual(["naming a directory does not make a recursive search safe"]);
    const withoutPointer = procedure.replace(", found only with content searches that follow section 1)", ")");
    expect(withoutPointer).not.toBe(procedure);
    expect(procedureProblems(withoutPointer)).toEqual(["the reference check points to section 1"]);
    expect(procedureProblems("")).toHaveLength(procedureNeeds.length + 6);
  });
});

describe("correction package 3: the procedure protects every file §7.6 protects (N-4, DC-5)", () => {
  /** The backticked patterns of §7.6 item 2's list of known secret-bearing files. */
  function methodologyPatterns(text: string): string[] {
    const list = /Known secret-bearing files \(listed by the Charter or matching ([^)]*)\)/.exec(text)?.[1] ?? "";
    return [...list.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
  }
  function procedurePatterns(text: string): string[] {
    const paragraph = /\*\*Protected files, throughout this procedure\.\*\*[^\n]*/.exec(text)?.[0] ?? "";
    return [...paragraph.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
  }
  const inProcedure = procedurePatterns(readProcedure());

  it("covers every pattern of the distributed methodology's list", async () => {
    const patterns = methodologyPatterns((await distributedMethodology()) ?? "");
    expect(patterns.length).toBeGreaterThanOrEqual(12);
    expect(patterns.filter((pattern) => !inProcedure.includes(pattern))).toEqual([]);
  });
  if (explicitRoot !== undefined && explicitRoot !== "") {
    it("covers every pattern of the development copy's list (explicit root named by the caller)", () => {
      const patterns = methodologyPatterns(rulesOf(readFileSync(path.join(explicitRoot, MIGRATE), "utf8")));
      expect(patterns.length).toBeGreaterThanOrEqual(12);
      expect(patterns.filter((pattern) => !inProcedure.includes(pattern))).toEqual([]);
    });
  }
});
