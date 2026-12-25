import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Story v3/010, slice 1 (plan section 6.2, item 1): static guards on the Skill `rdd-rename-version` and on the methodology and constitution text that define it. They prove
 * that the instructions are complete and consistent with the approved specification; they do not prove that an agent obeys them (that is the outcome oracle's and the real-agent
 * runs' business). The development copy is read only from an explicit root named by the caller, as for every development-copy check of this workspace; without one these
 * checks are skipped and prove nothing (run with `RDD_DEVELOPMENT_COPY_ROOT` set to the repository root).
 */

const root = process.env["RDD_DEVELOPMENT_COPY_ROOT"];
const suite = root === undefined ? describe.skip : describe;
const read = (...parts: string[]): string => readFileSync(path.join(root as string, ...parts), "utf8");

suite("the Skill rdd-rename-version (development copy)", () => {
  const skill = (): string => read(".claude", "skills", "rdd-rename-version", "SKILL.md");

  it("has identical directory name, frontmatter name and slash command, and a one-line description", () => {
    const text = skill();
    const front = /^---\nname: (\S+)\ndescription: ([^\n]+)\n---\n/.exec(text);
    expect(front?.[1]).toBe("rdd-rename-version");
    expect(front?.[2]?.length).toBeGreaterThan(40);
    expect(text).toContain("# Version Rename");
  });

  it("states the input grammar: explicit target, source explicit or the sole active version, ambiguity refused, no redundant confirmation", () => {
    const text = skill();
    for (const part of ["`<source> to <target>`", "A single name is the target", "The **target is always explicit.**", "exactly one version is `In Development`", "Never select a source by highest version number", "the whole prompt `v2.1` is enough", "Do not ask for confirmation or clarification when source and target are unambiguous"]) expect(text, part).toContain(part);
  });

  it("lists every refusal condition and says a refusal changes nothing, including no marker or lock file", () => {
    const text = skill();
    const list = /\*\*Refuse, saying which rule failed[\s\S]*?A refusal leaves/.exec(text)?.[0] ?? "";
    for (const part of ["the target is missing", "several versions are `In Development` and no source is named", "no version is `In Development`", "does not exist, or is not recorded `In Development`", "the target already exists", "violates the naming rules", "the prompt is ambiguous"]) expect(list, part).toContain(part);
    expect(text).toContain("byte-for-byte unchanged");
    expect(text).toContain("no temporary, marker or lock file is written");
  });

  it("carries the whole preflight before the first write: source status, naming rules in order, the migration lock, the Sandbox case, readable documents, coordination", () => {
    const text = skill();
    const preflight = text.slice(text.indexOf("## 2. Preflight"), text.indexOf("## 3. Recovery Detection"));
    for (const part of ["`Status` field reads `In Development`", "at most 255 bytes", "not `.` and not `..`", "no leading `.`", "no whitespace, and none of `[`, `]`, `(`, `)`, `<`, `>`, `#`, `?`, `%`", "a case-only change is refused", "`ISSUES`, `RELEASE-BLOCKERS`, `stories` or `fixes`", ".000-migration.lock", "More than one: refuse", "never a symbolic link", "1 MiB", "Orchestrator", "Do not pull, merge, commit or push"]) expect(preflight, part).toContain(part);
    expect(preflight.indexOf("Target name")).toBeLessThan(preflight.indexOf("Migration lock"));
    expect(preflight).toContain("complete before the first write");
  });

  it("recovers only from the filesystem and records, never from a compatible target or the Formerly record, and keeps no operational state", () => {
    const text = skill();
    const recovery = text.slice(text.indexOf("## 3. Recovery Detection"), text.indexOf("## 4. Perform the Rename"));
    for (const part of ["No journal, recovery manifest, lock file, marker, transaction state or other persistent operational state", "never sufficient evidence", "both versions named explicitly", "never modified on the assumption that it is a partial rename", "never suffices on its own", "cannot be established confidently, **stop without a further change**", "`<source>/` **and** `<target>/` exist"]) expect(recovery, part).toContain(part);
  });

  it("performs five ordered steps, with the Formerly field written once per rename and preserved facts listed", () => {
    const text = skill();
    const steps = text.slice(text.indexOf("## 4. Perform the Rename"), text.indexOf("## 5. Structural References"));
    const order = ["Rename the directory", "Rename the hub", "Move the Sandbox case directory", "change the title", "Repair the structural references"].map((part) => steps.indexOf(part));
    expect(order.every((index) => index >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    for (const part of ["`- **Formerly:** <old-name> (renamed <YYYY-MM-DD>)`", "oldest first", "Write it once per rename", "Story 000, if present, keeps its number and closure", "every Story, Issue and Release Blocker identifier", "approvals and their dates", "task checkboxes"]) expect(steps, part).toContain(part);
  });

  it("classifies references by fixed rules R1 to R6 and lists what is never rewritten", () => {
    const text = skill();
    const refs = text.slice(text.indexOf("## 5. Structural References"), text.indexOf("## 6. Verify & Report"));
    for (const part of ["**R1 Link destinations.**", "**R2 Link text that mirrors its destination.**", "**R3 Path identifiers in inline code.**", "**R4 Titles and the `Formerly` record**", "**R5 The `Version` field of the Story hubs of the renamed version.**", "**R6 Sandbox routes.**", "only when it leads to a case in the moved Sandbox directory", "A route inside a URL, a command or a sentence is left.", "only when every path it stands for lies in `knowledge/ongoing/<source>/` or in the moved Sandbox directory", "Story 000's hub included", "records the version the Story belongs **now**", "a Story hub of any other version", "Do **not** perform a global text replacement", "fenced code blocks", "HTML comments", "`tests/status/`", "product version strings", "do not rewrite it", "References inside Sandbox source files are not rewritten"]) expect(refs, part).toContain(part);
  });

  it("verifies, runs the self-validation rule once, reports the required fields and never claims a product version changed", () => {
    const text = skill();
    const report = text.slice(text.indexOf("## 6. Verify & Report"), text.indexOf("## 7. Execution Boundaries"));
    for (const part of ["[Machine-Readable Record Contracts](","DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts)", "agent self-validation rule once", "by class (R1 to R6)", "no Story hub of the renamed version still names the source in its `Version` field", "deliberately left", "no product version, manifest, tag, release artifact or Git state was touched", "other working copies and branches", "State plainly what could not be verified", "Never state that the release scope or any product version changed"]) expect(report, part).toContain(part);
  });

  it("states the execution boundaries: no code, no manifests or tags, no tests, no Git, no stage or registry change, the Fundamental exception", () => {
    const text = skill();
    const bounds = text.slice(text.indexOf("## 7. Execution Boundaries"));
    for (const part of ["package manifests, lock files, application version numbers, Git tags", "Do not run tests or regenerate `tests/status/TEST-STATUS.md`", "do not deploy, tag, commit, push, pull or merge", "Change no Story stage, registry row, status or approval", "link and path repairs only", "never modify an existing version that is not the source"]) expect(bounds, part).toContain(part);
  });

  it("links the methodology's anchors and contains no operational engine: no script, no command that renames", () => {
    const text = skill();
    expect(text).not.toMatch(/```(?:sh|bash|js|ts)/);
    expect(text).toContain("DEVELOPMENT_METHODOLOGY.md#machine-readable-record-contracts");
  });
});

suite("the methodology and the constitution (development copies)", () => {
  it("define the command in section 6 and the Formerly field in section 1, with the Fundamental exception in the boundaries; the steps stand in the Skill only (Story v3.1/008)", () => {
    const text = read("DEVELOPMENT_METHODOLOGY.md");
    for (const part of ["### `/rdd-rename-version` — Rename an In Development Version", "optional, informational field `Formerly`", "outside the machine-readable contracts", "it is never sufficient evidence that a rename was completed or interrupted", "RDD version names and product versions are independent", "The only exceptions are `/rdd-rename-version` and, for artifacts that a release moves, `/rdd-release-version`: they repair structural references (links and path identifiers) in Fundamental without changing its content."]) expect(text, part).toContain(part);
    // what the methodology said of the steps until Story v3.1/008 stands in the Skill, and the methodology points to no step of its own
    const skill = read(".claude", "skills", "rdd-rename-version", "SKILL.md");
    for (const part of ["byte-for-byte unchanged", "no leading `.`", "**Migration lock.**", "**R5 The `Version` field of the Story hubs of the renamed version.**", "is **never sufficient evidence** of an interrupted rename", "writable, valid UTF-8 and at most 1 MiB"]) expect(skill, part).toContain(part);
    for (const step of ["byte-for-byte unchanged", "naming rules"]) expect(text, step).not.toContain(step);
  });

  it("carries exactly the approved constitution wording and nothing else about renaming", () => {
    const text = read("AGENTS.md");
    for (const part of ["`/rdd-register-version`, `/rdd-release-version` and `/rdd-rename-version` are separate version lifecycle operations governed by the methodology.", "`/rdd-rename-version` renames an `In Development` version and repairs its structural references within Knowledge, including Fundamental and Released version documents, as link and path repairs only; it changes no recorded fact, status, evidence or product version.", "Update it through reconciliation, including Story 0 migration; a version rename repairs only its structural references."]) expect(text, part).toContain(part);
    expect(text.match(/rename/gi)?.length).toBe(4);
  });
});
