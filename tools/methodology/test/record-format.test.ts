import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { BEGIN, END, formatBlock, readProcedure } from "./record-format-docs.js";

/**
 * Story 009, plan section 4.5.10 item 8 and risk T-4: the preparation record's format appears in two
 * texts, the methodology (installed with it) and the bootstrap procedure (used before installation).
 * Their delimited blocks must be byte-identical. The development copy is read only from an explicit
 * root named by the caller; the distributed copy is read through Core once it carries the block.
 */

const explicitRoot = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const METHODOLOGY = "DEVELOPMENT_METHODOLOGY.md";

/** Why the methodology text does not carry the format block; `undefined` when it does. */
export function blockProblem(text: string | undefined): string | undefined {
  return text !== undefined && formatBlock(text) !== undefined ? undefined : "the methodology does not carry the preparation-record format block";
}

async function distributedMethodology(): Promise<string | undefined> {
  if (!(await listMethodologyResources()).some((resource) => resource.path === METHODOLOGY)) return undefined;
  return new TextDecoder().decode(await readMethodologyResource(METHODOLOGY));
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
    expect(block).toMatch(/Immediately before the `mv`, in the same step, \(1\) recompute the source's digest/);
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
    expect(procedure).toMatch(/Without `--agent` no integration is recorded at all, and an agent integration cannot be added to an initialized project later \(Issue `Q-006`\)/);
    expect(procedure).not.toMatch(/`rdd adopt`[^.\n]*\b(installs|adds|provides) the Skills/);
  });
  it("preserves the other routes and the minimum-relocation statement", () => {
    expect(procedure).toMatch(/\| A valid manifest \*\*without\*\* the integration \| \*\*Limitation: an agent integration cannot be added to an initialized project\*\*/);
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
      const inDevelopment = formatBlock(readFileSync(path.join(explicitRoot, METHODOLOGY), "utf8"));
      const inProcedure = formatBlock(readProcedure());
      expect(inDevelopment).toBeDefined();
      expect(Buffer.from(inDevelopment ?? "").equals(Buffer.from(inProcedure ?? "x"))).toBe(true);
    });
  });
}
