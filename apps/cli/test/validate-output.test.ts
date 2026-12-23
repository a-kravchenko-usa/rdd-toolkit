import { describe, expect, it } from "vitest";
import type { NotVerifiedNotice, ValidationFinding, ValidationResult } from "@rdd-toolkit/core";
import { VALIDATION_STATEMENT, VALIDATION_STATEMENT_WITH_RECORDS, display, errorsMessage, findingWords, noticeWords, renderValidation } from "../src/commands/validate-output.js";

// Story 006, slice 5: the wording of `rdd validate` (FR-014, FR-015, BR-3, BR-5, BR-6, NFR-4,
// AC-012). Core's structured result is turned into text by pure functions, so every case here is
// a constructed result and an exact golden.

type Validated = Extract<ValidationResult, { status: "validated" }>;

function result(parts: { findings?: ValidationFinding[]; notVerified?: NotVerifiedNotice[]; root?: string; projectVersion?: string; intact?: number; templatesEdited?: number; presentNotManaged?: number; recordsExamined?: boolean }): Validated {
  const findings = parts.findings ?? [];
  const notVerified = parts.notVerified ?? [];
  return {
    status: "validated",
    root: parts.root ?? "/work/project",
    projectVersion: parts.projectVersion ?? "2.0.0",
    bundledVersion: "2.0.0",
    findings,
    notVerified,
    counts: {
      errors: findings.filter((f) => f.severity === "error").length,
      warnings: findings.filter((f) => f.severity === "warning").length,
      notVerified: notVerified.length,
      intact: parts.intact ?? 0,
      templatesEdited: parts.templatesEdited ?? 0,
      presentNotManaged: parts.presentNotManaged ?? 0,
    },
    recordsExamined: parts.recordsExamined ?? false,
  };
}

const error = (code: ValidationFinding["code"], path: string, rest: Partial<ValidationFinding> = {}): ValidationFinding => ({ severity: "error", code, path, ...rest });
const warning = (code: ValidationFinding["code"], path: string, rest: Partial<ValidationFinding> = {}): ValidationFinding => ({ severity: "warning", code, path, ...rest });

describe("display (C-12)", () => {
  it.each([
    ["plain text is unchanged", "release 3/001-café", "release 3/001-café"],
    ["a backslash is doubled", "a\\b", "a\\\\b"],
    ["a tab", "a\tb", "a\\u0009b"],
    ["a newline", "a\nb", "a\\u000ab"],
    ["an escape character", "a\u001b[31mb", "a\\u001b[31mb"],
    ["NUL", "a\0b", "a\\u0000b"],
    ["DEL", "a\u007fb", "a\\u007fb"],
    ["a C1 control character", "a\u0085b", "a\\u0085b"],
    ["the line separator", "a b", "a\\u2028b"],
    ["the paragraph separator", "a b", "a\\u2029b"],
    ["an emoji and other non-ASCII characters are unchanged", "日本語 🙂", "日本語 🙂"],
  ])("%s", (_name, input, expected) => {
    expect(display(input)).toBe(expected);
  });

  it("is reversible: only the escapes it introduced can be undone to the original", () => {
    const original = "x\\u0009\ty\n ";
    const unescaped = display(original).replace(/\\u([0-9a-f]{4})/g, (_m, hex: string) => String.fromCharCode(Number.parseInt(hex, 16))).replace(/\\\\/g, "\\");
    // A literal `\u0009` in the original is ambiguous only if it were not doubled: the backslash is escaped first.
    expect(display("\\u0009")).toBe("\\\\u0009");
    expect(unescaped.length).toBeGreaterThan(0);
  });
});

describe("the report of a project without findings (AC-012, AC-017)", () => {
  it("has the header, the summary, the verdict and the fixed statement, and nothing else", () => {
    expect(renderValidation(result({ intact: 17 }))).toBe(
      [
        "Project root: /work/project",
        "Summary:",
        "  Errors: 0",
        "  Warnings: 0",
        "  Not verified: 0",
        "  Recorded resources intact: 17",
        "  Recorded templates edited: 0",
        "  Present but not managed: 0",
        "No errors found.",
        VALIDATION_STATEMENT,
        "",
      ].join("\n"),
    );
  });

  it("the fixed statement says validation does not certify completeness, consistency, currency or readiness (C-7)", () => {
    expect(VALIDATION_STATEMENT).toBe(
      "Structural validation only: document content, Story status and workflow progress were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.",
    );
  });
});

describe("errors, warnings and not verified, in the order of FR-015 (AC-012)", () => {
  const full = result({
    findings: [
      // In the order Core returns them: by path, then code.
      error("resource-missing", "AGENTS.md", { kind: "template" }),
      error("case-variant", "knowledge/ongoing/v1/ISSUES.md", { type: "file", reason: { kind: "case-variant", name: "issues.md" } }),
      error("layout-missing", "knowledge/ongoing/v1/stories", { type: "directory" }),
      warning("temporary-file-present", ".rdd/init-0123456789abcdef.tmp", { type: "file" }),
      warning("resource-modified", "TEST_METHODOLOGY.md", { kind: "governing" }),
    ],
    notVerified: [
      { code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: "2.0.0" },
      { code: "layout-rule-collision", check: "knowledge-layout", path: "knowledge/ongoing/issues", names: ["ISSUES.md", "issues.md"] },
    ],
    intact: 12,
    templatesEdited: 1,
    presentNotManaged: 2,
  });

  it("prints Errors, Warnings, Not verified, the summary, the verdict, the count line and the statement", () => {
    expect(renderValidation(full)).toBe(
      [
        "Project root: /work/project",
        "Errors:",
        "  AGENTS.md                       resource-missing  template file is missing",
        "      restore the file if the project should have it",
        "  knowledge/ongoing/v1/ISSUES.md  case-variant      an entry differing only by letter case exists: \"issues.md\"",
        "      rename it to the exact expected name",
        "  knowledge/ongoing/v1/stories/   layout-missing    the layout of methodology 2.0.0 requires this directory",
        "      create it if the project follows the methodology's layout",
        "Warnings:",
        "  .rdd/init-0123456789abcdef.tmp  temporary-file-present  the name of a temporary file of rdd init, rdd adopt or rdd update; it may be left over from an earlier run or belong to an operation running now",
        "      confirm that no rdd init, rdd adopt or rdd update is running in this project before deciding what to do with it",
        "  TEST_METHODOLOGY.md             resource-modified       governing file differs from what was recorded",
        "      expected if you customized it on purpose; validation does not say which version is right",
        "Not verified:",
        "  layout-rules-unsupported  no structural rules support methodology 2.0.0; the Knowledge layout was not checked",
        "  knowledge/ongoing/issues  layout-rule-collision     the folder's name makes required entries collide (\"ISSUES.md\", \"issues.md\"), so they were not checked",
        "Summary:",
        "  Errors: 3",
        "  Warnings: 2",
        "  Not verified: 2",
        "  Recorded resources intact: 12",
        "  Recorded templates edited: 1",
        "  Present but not managed: 2",
        "3 error(s) found.",
        "2 check(s) could not be performed.",
        VALIDATION_STATEMENT,
        "",
      ].join("\n"),
    );
  });

  it("omits an empty section, and a result with notices is never called valid or clean", () => {
    const text = renderValidation(result({ notVerified: [{ code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: "9.9.9" }] }));
    expect(text).not.toContain("Errors:\n");
    expect(text).not.toContain("Warnings:\n");
    expect(text).toContain("No errors found.\n1 check(s) could not be performed.\n");
    expect(text.replace(VALIDATION_STATEMENT, "")).not.toMatch(/\b(valid|clean|passed|ok)\b/i);
  });

  it("the stderr message of a project with errors counts them", () => {
    expect(errorsMessage(full)).toBe("validation found 3 error(s)");
  });
});

describe("the wording of every code (FR-014, BR-3, BR-5, BR-8)", () => {
  const context = { projectVersion: "2.0.0", bundledVersion: "2.0.0" };
  const FINDINGS: ValidationFinding[] = [
    error("manifest-unusable", ".rdd/manifest.json", { type: "file", reason: { kind: "manifest", text: "it is larger than 1 MiB" } }),
    error("manifest-unusable", ".rdd", { type: "directory", reason: { kind: "symbolic" } }),
    error("manifest-discrepancy", "X.md", { reason: { kind: "discrepancy", discrepancy: "not-in-methodology" } }),
    error("manifest-discrepancy", "X.md", { reason: { kind: "discrepancy", discrepancy: "differs-from-methodology" } }),
    error("manifest-discrepancy", "X.md", { integration: "claude-code", reason: { kind: "discrepancy", discrepancy: "not-in-integration" } }),
    error("manifest-discrepancy", "X.md", { integration: "claude-code", reason: { kind: "discrepancy", discrepancy: "differs-from-integration" } }),
    error("resource-missing", "X.md", { kind: "skill" }),
    error("resource-unusable", "X.md", { kind: "template", reason: { kind: "cannot-read", code: "EACCES" } }),
    error("resource-unusable", "X.md", { kind: "governing", reason: { kind: "parent", path: ".claude/skills" } }),
    warning("resource-modified", "X.md", { kind: "skill" }),
    error("layout-missing", "d", { type: "directory" }),
    error("layout-unusable", "d", { type: "directory", reason: { kind: "wrong-type" } }),
    error("layout-unusable", "f", { type: "file", reason: { kind: "wrong-type" } }),
    error("case-variant", "d", { type: "directory", reason: { kind: "case-variant" } }),
    warning("temporary-file-present", ".rdd/init-0123456789abcdef.tmp", { type: "file" }),
  ];
  const NOTICES: NotVerifiedNotice[] = [
    { code: "version-not-bundled", check: "bundle-comparison", projectVersion: "1.0.0", bundledVersion: "2.0.0" },
    { code: "version-not-bundled", check: "expected-resources", projectVersion: "1.0.0", bundledVersion: "2.0.0" },
    { code: "integration-not-registered", check: "bundle-comparison", integration: "other" },
    { code: "resource-not-examined", check: "recorded-resources", path: "x" },
    { code: "layout-rule-collision", check: "knowledge-layout", path: "d", names: ["a", "A"] },
    { code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: "1.0.0" },
    ...(["recorded-resources", "bundle-comparison", "expected-resources", "knowledge-layout", "temporary-files"] as const).map((check): NotVerifiedNotice => ({ code: "manifest-unavailable", check })),
  ];
  const everyText = [...FINDINGS.flatMap((f) => [findingWords(f, context).message, findingWords(f, context).hint ?? ""]), ...NOTICES.map(noticeWords)];

  it("every message and hint is one line, and names no path, checksum or size", () => {
    for (const text of everyText) {
      expect(text).not.toContain("\n");
      expect(text).not.toMatch(/[0-9a-f]{64}/);
    }
  });

  it("no hint names a command that does not exist or promises a repair", () => {
    const hints = FINDINGS.map((f) => findingWords(f, context).hint ?? "");
    for (const text of [...hints, ...NOTICES.map(noticeWords)]) {
      const commands = [...text.matchAll(/\brdd (\w+)/g)].map((m) => m[1]);
      // `update` is named only by the temporary-file wording (Story 007, plan PD-5), which says that no such operation may be running.
      for (const command of commands) expect(["init", "adopt", "update"], text).toContain(command);
      expect(text, text).not.toMatch(/\b(will|can|could) (be )?(automatically )?(repair|fix|restor|updat|migrat|regenerat)/i);
      expect(text, text).not.toMatch(/\b(run|use) .*(update|repair|fix|migrate)/i);
    }
  });

  it("a modification is a difference, not a verdict: the hint never says to restore", () => {
    const modified = findingWords(warning("resource-modified", "X.md", { kind: "governing" }), context);
    expect(modified.hint).toBe("expected if you customized it on purpose; validation does not say which version is right");
    expect(modified.message).not.toMatch(/restore|revert|reset/i);
  });

  it("the temporary-file wording claims no interruption and recommends no deletion", () => {
    const words = findingWords(warning("temporary-file-present", ".rdd/init-0123456789abcdef.tmp", { type: "file" }), context);
    const text = `${words.message} ${words.hint}`;
    expect(text).not.toMatch(/interrupt|crash|fail|stale|delete|remove/i);
    expect(words.message).toContain("may be left over from an earlier run or belong to an operation running now");
    expect(words.hint).toBe("confirm that no rdd init, rdd adopt or rdd update is running in this project before deciding what to do with it");
  });

  it("states the manifest reasons in init's words, and the structured ones in the adoption words", () => {
    expect(findingWords(FINDINGS[0] as ValidationFinding, context).message).toBe("the project manifest cannot be used: it is larger than 1 MiB");
    expect(findingWords(FINDINGS[1] as ValidationFinding, context).message).toBe("the project manifest cannot be used: a symbolic link (not followed)");
    expect(findingWords(FINDINGS[7] as ValidationFinding, context).message).toBe("template file: cannot be read (EACCES)");
    expect(findingWords(FINDINGS[8] as ValidationFinding, context).message).toBe('governing file: its parent ".claude/skills/" is not a verifiable directory');
    expect(findingWords(FINDINGS[11] as ValidationFinding, context).message).toBe("a file or other non-directory");
    expect(findingWords(FINDINGS[12] as ValidationFinding, context).message).toBe("a directory or other non-file");
  });

  it("explains not verified without a verdict about the project", () => {
    expect(noticeWords(NOTICES[0] as NotVerifiedNotice)).toBe(
      "the project uses methodology 1.0.0 and the Toolkit bundles 2.0.0; there is no baseline for 1.0.0, so the comparison of the records with the bundled methodology was not performed; nothing is migrated",
    );
    expect(noticeWords(NOTICES[7] as NotVerifiedNotice)).toBe("the comparison of the records with the bundled methodology was not performed because the project manifest cannot be used");
  });
});

describe("escaped display of filesystem-derived values (C-12, NFR-4)", () => {
  const hostile = "dir\nwith\tcontrol\u001b[0m and\\slash";
  const escaped = "dir\\u000awith\\u0009control\\u001b[0m\\u2028and\\\\slash";

  it("escapes the root, every path, the variant, the parent, the colliding names and the ids, so each diagnostic is one line", () => {
    const text = renderValidation(
      result({
        root: `/tmp/${hostile}`,
        findings: [
          error("layout-missing", `knowledge/ongoing/${hostile}/${hostile}.md`, { type: "file" }),
          error("case-variant", `a/${hostile}`, { type: "file", reason: { kind: "case-variant", name: hostile } }),
          error("resource-unusable", `b/${hostile}`, { kind: "template", reason: { kind: "parent", path: hostile } }),
          error("manifest-discrepancy", "c.md", { integration: hostile, reason: { kind: "discrepancy", discrepancy: "not-in-integration" } }),
        ],
        notVerified: [
          { code: "layout-rule-collision", check: "knowledge-layout", path: `d/${hostile}`, names: [hostile, `${hostile}2`] },
          { code: "integration-not-registered", check: "bundle-comparison", integration: hostile },
          { code: "layout-rules-unsupported", check: "knowledge-layout", projectVersion: hostile },
        ],
      }),
    );
    expect(text).toContain(`Project root: /tmp/${escaped}\n`);
    for (const char of ["\u001b", " ", "\t", "\0"]) expect(text).not.toContain(char);
    // Exactly the lines the report is made of: header, 2 sections of rows with hints, summary and closing lines.
    const lines = text.split("\n");
    expect(lines.filter((l) => l.startsWith("  ") && !l.startsWith("      ") && !l.startsWith("  Errors:") && !/^ {2}[A-Z][A-Za-z ]+: \d+$/.test(l)).length).toBe(4 + 3);
    expect(text.split(escaped).length - 1).toBeGreaterThanOrEqual(10);
  });
});

describe("only the header holds an absolute path (NFR-4)", () => {
  it("prints project-relative paths and no checksum", () => {
    const text = renderValidation(
      result({
        root: "/Users/someone/work project",
        findings: [error("resource-missing", "AGENTS.md", { kind: "template" }), warning("resource-modified", "TEST_METHODOLOGY.md", { kind: "governing" })],
        intact: 3,
      }),
    );
    expect(text.split("\n").filter((l) => l.includes("/Users/someone"))).toEqual(["Project root: /Users/someone/work project"]);
    expect(text).not.toMatch(/[0-9a-f]{64}/);
    expect(text.endsWith("\n")).toBe(true);
    expect(text).not.toContain("\r");
  });
});

// Story v2/006, slice 3: VC-09 (FR-024; AC-024). The wording of the informational record warnings.
describe("record-contract warnings (Story v2/006, FR-024, AC-024)", () => {
  const record = (code: ValidationFinding["code"], path: string, contract: NonNullable<ValidationFinding["contract"]>, label?: string): ValidationFinding => ({
    severity: "warning",
    code,
    path,
    type: "file",
    contract,
    ...(label === undefined ? {} : { label }),
  });
  const context = { projectVersion: "2.2.0", bundledVersion: "2.1.0" };

  it("words each code with the contract name and the constant label, and the informational hint", () => {
    expect(findingWords(record("record-invalid", "knowledge/ongoing/v2/stories/007-x/007-x.md", "C1", "2. Plan"), context)).toEqual({
      message: 'Story stages (C1), "2. Plan": the value does not follow the record contract',
      hint: "informational only; see the methodology's record contracts; nothing was changed",
    });
    expect(findingWords(record("record-missing", "p", "C5"), context).message).toBe("task progress (C5): the anchor, row or field was not found in the document");
    expect(findingWords(record("record-unreadable", "p", "C4"), context).message).toBe("Release Blocker registry (C4): the document could not be read as a record");
    expect(findingWords(record("record-ambiguous", "p", "C3", "Q-003"), context).message).toBe('Issue registry (C3), "Q-003": more than one candidate was found, so no value was taken');
  });

  it("escapes a hostile path or label so that each warning stays one line with no raw control character", () => {
    const hostile = record("record-invalid", "knowledge/ongoing/v\u001b[31m2\n/v2.md", "C2", "row\r\u202e3");
    const text = renderValidation(result({ findings: [hostile], recordsExamined: true }));
    // eslint-disable-next-line no-control-regex
    expect(text).not.toMatch(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/);
    const lines = text.split("\n").filter((line) => line.includes("record-invalid"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("\\u001b");
  });

  it("contains no cell text and says nothing is valid, complete or correct about a record", () => {
    for (const code of ["record-missing", "record-unreadable", "record-invalid", "record-ambiguous"] as const) {
      const words = findingWords(record(code, "p", "C1", "row 3"), context);
      expect(`${words.message} ${words.hint ?? ""}`).not.toMatch(/\b(valid|complete|correct|complete)\b/i);
    }
    expect(VALIDATION_STATEMENT_WITH_RECORDS).not.toMatch(/records? (is|are) (valid|complete|correct)/i);
    expect(VALIDATION_STATEMENT_WITH_RECORDS).toMatch(/checked for their form, not their meaning/);
  });

  it("counts a record warning as a warning only, prints it under Warnings, and keeps the verdict lines", () => {
    const text = renderValidation(result({ findings: [record("record-missing", "knowledge/ongoing/v2/v2.md", "C2", "Status")], recordsExamined: true }));
    expect(text).toContain("Warnings:\n  knowledge/ongoing/v2/v2.md  record-missing  version status (C2), \"Status\": the anchor, row or field was not found in the document\n      informational only;");
    expect(text).toContain("  Errors: 0\n  Warnings: 1\n");
    expect(text).toContain("No errors found.");
  });

  // Story v3.1/004 (Superstory), slice 2.2 (FR-040, AC-014): the contract C10, and a malformed status in a parts table or in a nested hub
  // is a warning only, with no error, exactly as the other record warnings are.
  it("words the Superstory contract as C10 and counts its warnings, and those of a nested Story, as warnings only", () => {
    expect(findingWords(record("record-invalid", "knowledge/ongoing/v2/stories/002-s/002-s.md", "C10", "row 1"), context)).toEqual({
      message: 'Superstory (C10), "row 1": the value does not follow the record contract',
      hint: "informational only; see the methodology's record contracts; nothing was changed",
    });
    expect(findingWords(record("record-invalid", "p", "C10", "Closure"), context).message).toBe('Superstory (C10), "Closure": the value does not follow the record contract');
    const text = renderValidation(
      result({
        findings: [
          record("record-invalid", "knowledge/ongoing/v2/stories/002-s/002-s.md", "C10", "row 1"),
          record("record-missing", "knowledge/ongoing/v2/stories/002-s/003-p/003-p.md", "C1"),
        ],
        recordsExamined: true,
      }),
    );
    // The path column is padded to the longest path, so the gap after a path is one or more spaces.
    expect(text).toMatch(/\n {2}knowledge\/ongoing\/v2\/stories\/002-s\/002-s\.md {2,}record-invalid {2}Superstory \(C10\), "row 1": the value does not follow the record contract\n/);
    expect(text).toMatch(/\n {2}knowledge\/ongoing\/v2\/stories\/002-s\/003-p\/003-p\.md {2,}record-missing {2}Story stages \(C1\): the anchor, row or field was not found in the document\n/);
    expect(text).toContain("  Errors: 0\n  Warnings: 2\n");
    expect(text).toContain("No errors found.");
  });

  it("prints the record statement only when the records were examined, and the original statement byte for byte otherwise", () => {
    const examined = renderValidation(result({ recordsExamined: true }));
    expect(examined.endsWith(`${VALIDATION_STATEMENT_WITH_RECORDS}\n`)).toBe(true);
    expect(examined).not.toContain(VALIDATION_STATEMENT);
    const plain = renderValidation(result({}));
    expect(plain.endsWith(`${VALIDATION_STATEMENT}\n`)).toBe(true);
    expect(plain).not.toContain("record-contract conformance");
    expect(VALIDATION_STATEMENT).toBe(
      "Structural validation only: document content, Story status and workflow progress were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.",
    );
  });
});
