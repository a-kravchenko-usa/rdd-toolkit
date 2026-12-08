import { describe, expect, it } from "vitest";
import type { AgentAdapter } from "@rdd-toolkit/agents";
import type { AdoptionFileEntry, AdoptionInspection, AdoptionPathEntry, AdoptionResult } from "@rdd-toolkit/core";
import { createAdoptCommand, run } from "../src/index.js";
import { MANAGED_STATEMENT, reasonText } from "../src/commands/adopt-output.js";
import { capture } from "./helpers.js";
import { tempDir } from "./init-helpers.js";

const file = (path: string, kind: AdoptionFileEntry["kind"], state: AdoptionFileEntry["state"], extra: Partial<AdoptionFileEntry> = {}): AdoptionFileEntry => ({
  path,
  kind,
  state,
  ...extra,
});
const dir = (path: string, state: AdoptionPathEntry["state"], extra: Partial<AdoptionPathEntry> = {}): AdoptionPathEntry => ({ path, type: "directory", state, ...extra });

const base: AdoptionInspection = {
  methodologyVersion: "2.0.0",
  resources: [
    file("AGENTS.md", "template", "customized"),
    file("DEVELOPMENT_METHODOLOGY.md", "governing", "identical"),
    file("PRODUCT_METHODOLOGY.md", "template", "absent"),
    file("TEST_METHODOLOGY.md", "governing", "unverifiable", { reason: { kind: "symbolic" } }),
  ],
  integrations: [],
  structure: [dir("knowledge", "present"), dir("knowledge/fundamental", "present"), dir("knowledge/ongoing", "absent")],
  manifestPath: [dir(".rdd", "absent"), { path: ".rdd/manifest.json", type: "manifest", state: "absent" }],
  blocking: [],
};

const RESOURCE_ROWS = `Methodology resources:
  AGENTS.md                   template   customized
  DEVELOPMENT_METHODOLOGY.md  governing  identical
  PRODUCT_METHODOLOGY.md      template   absent
  TEST_METHODOLOGY.md         governing  unverifiable: a symbolic link (not followed)
`;
const STRUCTURE_ROWS = `Project structure:
  knowledge/              directory  present
  knowledge/fundamental/  directory  present
  knowledge/ongoing/      directory  absent
Project manifest:
  .rdd/               directory  absent
  .rdd/manifest.json  manifest   absent
`;
const HEADER = "Project root: /p\nBundled methodology: 2.0.0\n";

async function invoke(args: string[], result: AdoptionResult | (() => AdoptionResult), adapters?: readonly AgentAdapter[]) {
  const io = capture();
  const calls: unknown[] = [];
  const command = createAdoptCommand({
    adopt: async (request) => {
      calls.push(request);
      return typeof result === "function" ? result() : result;
    },
    getToolkitVersion: () => "0.0.0",
    ...(adapters === undefined ? {} : { adapters }),
  });
  const code = await run(["adopt", ...args], { commands: [command], ...io, getVersion: () => "0.0.0", base: tempDir() });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text, calls };
}

describe("reason texts (plan §1.4)", () => {
  it("words every unverifiable reason, and a wrong type by what is expected", () => {
    expect(reasonText({ kind: "symbolic" }, "file")).toBe("a symbolic link (not followed)");
    expect(reasonText({ kind: "wrong-type" }, "file")).toBe("a directory or other non-file");
    expect(reasonText({ kind: "wrong-type" }, "directory")).toBe("a file or other non-directory");
    expect(reasonText({ kind: "case-variant", name: "agents.md" }, "file")).toBe('an entry differing only by letter case exists: "agents.md"');
    expect(reasonText({ kind: "case-variant" }, "file")).toBe("an entry differing only by letter case exists");
    expect(reasonText({ kind: "cannot-examine", code: "EACCES" }, "file")).toBe("cannot be examined (EACCES)");
    expect(reasonText({ kind: "cannot-read", code: "EIO" }, "file")).toBe("cannot be read (EIO)");
    expect(reasonText({ kind: "parent", path: ".claude" }, "file")).toBe('its parent ".claude/" is not a verifiable directory');
  });
});

describe("the report (FR-002, FR-009, FR-018, AC-002, AC-016)", () => {
  it("prints the inspection, the managed-resources statement and the summary, and exits 0", async () => {
    const out = await invoke([], { status: "inspected", root: "/p", inspection: base });
    expect(out.code).toBe(0);
    expect(out.stderr).toBe("");
    expect(out.stdout).toBe(
      `${HEADER}${RESOURCE_ROWS}${STRUCTURE_ROWS}${MANAGED_STATEMENT}\n` +
        'Report only: nothing was changed. "rdd adopt --confirm" would record 1 resource as identical to the bundled methodology 2.0.0; 3 would not be managed.\n',
    );
    expect(out.calls).toEqual([expect.objectContaining({ confirm: false, toolkitVersion: "0.0.0" })]);
  });

  it("pluralizes the counts", async () => {
    const two = { ...base, resources: base.resources.map((r) => ({ ...r, state: "identical" as const })) };
    const out = await invoke([], { status: "inspected", root: "/p", inspection: two });
    expect(out.stdout.trim().split("\n").at(-1)).toBe(
      'Report only: nothing was changed. "rdd adopt --confirm" would record 4 resources as identical to the bundled methodology 2.0.0; 0 would not be managed.',
    );
  });

  it("states that the project is not certified, and never claims it conforms", async () => {
    const out = await invoke([], { status: "inspected", root: "/p", inspection: base });
    expect(out.stdout).toContain("Adoption does not certify that the project is complete, consistent or ready for development.");
    expect(out.stdout).not.toMatch(/conform|ready to use|is complete\./i);
  });

  it("with an integration: a section per integration, the adapter note, and the note for an integration with nothing verified", async () => {
    const inspection: AdoptionInspection = {
      ...base,
      integrations: [
        {
          id: "claude-code",
          files: [file(".claude/skills/rdd-fix/SKILL.md", "skill", "absent", { integration: "claude-code" }), file("CLAUDE.md", "template", "customized", { integration: "claude-code" })],
        },
      ],
    };
    const out = await invoke(["--agent", "claude-code"], { status: "inspected", root: "/p", inspection });
    expect(out.code).toBe(0);
    expect(out.stdout).toContain(
      `Integration claude-code:
  .claude/skills/rdd-fix/SKILL.md  skill      absent
  CLAUDE.md                        template   customized
`,
    );
    expect(out.stdout).toContain(
      `Notes:
  CLAUDE.md (claude-code): Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files.
  Integration claude-code: no file is identical, so it would be recorded with no resources; that does not make the integration ready to use.
`,
    );
    expect(out.calls).toEqual([expect.objectContaining({ confirm: false, integrationSources: [expect.objectContaining({ id: "claude-code" })] })]);
  });

  it("omits the notes for a test-only adapter without the member, and keeps the nothing-verified note", async () => {
    const adapter: AgentAdapter = {
      id: "test-agent",
      displayName: "Test",
      executable: "test-agent",
      contribute: () => ({ directories: [], files: [] }),
      invocation: { fixedArguments: [], promptPrefix: [], commandPrompt: (c) => c, refusePrompt: () => undefined },
    };
    const inspection: AdoptionInspection = { ...base, integrations: [{ id: "test-agent", files: [file("x.md", "skill", "customized", { integration: "test-agent" })] }] };
    const out = await invoke(["--agent", "test-agent"], { status: "inspected", root: "/p", inspection }, [adapter]);
    expect(out.stdout).toContain("Notes:\n  Integration test-agent: no file is identical, so it would be recorded with no resources;");
    expect(out.stdout).not.toContain("(test-agent):");
  });
});

describe("refusals (FR-008, PD-5, AC-004, AC-007)", () => {
  const conflict = { path: ".rdd", type: "directory" as const, conflict: { reason: "symbolic" as const } };
  const blockedInspection: AdoptionInspection = {
    ...base,
    manifestPath: [dir(".rdd", "unverifiable", { reason: { kind: "symbolic" } }), { path: ".rdd/manifest.json", type: "manifest", state: "unverifiable", reason: { kind: "parent", path: ".rdd" } }],
    blocking: [
      { kind: "manifest-path", conflicts: [conflict] },
      {
        kind: "methodology-not-recognized",
        noneFound: false,
        governing: [file("DEVELOPMENT_METHODOLOGY.md", "governing", "customized"), file("TEST_METHODOLOGY.md", "governing", "unverifiable", { reason: { kind: "symbolic" } })],
      },
    ],
  };
  const BLOCK = `rdd: error: adoption refused because of 2 blocking findings
  the project manifest cannot be created safely:
    .rdd/: a symbolic link exists
  no governing document matches the bundled methodology 2.0.0, so the methodology this project follows cannot be established:
    DEVELOPMENT_METHODOLOGY.md: customized
    TEST_METHODOLOGY.md: unverifiable: a symbolic link (not followed)
Nothing was changed.
`;

  it("a report and a confirmed run with blocking findings print the inspection on stdout and the findings on stderr, exit 1", async () => {
    const reported = await invoke([], { status: "inspected", root: "/p", inspection: blockedInspection });
    const confirmed = await invoke(["--confirm"], { status: "refused", root: "/p", inspection: blockedInspection });
    for (const out of [reported, confirmed]) {
      expect(out.code).toBe(1);
      expect(out.stderr).toBe(BLOCK);
      expect(out.stdout.startsWith(HEADER)).toBe(true);
      expect(out.stdout).toContain("  .rdd/               directory  unverifiable: a symbolic link (not followed)\n");
      expect(out.stdout).toContain("  .rdd/manifest.json  manifest   unverifiable: its parent \".rdd/\" is not a verifiable directory\n");
      expect(out.stdout).not.toContain("Report only");
      expect(out.stdout).not.toContain(MANAGED_STATEMENT);
    }
    expect(confirmed.calls).toEqual([expect.objectContaining({ confirm: true })]);
  });

  it("no methodology found: the message names rdd init, with the singular finding", async () => {
    const none: AdoptionInspection = {
      ...base,
      resources: base.resources.map((r) => ({ path: r.path, kind: r.kind, state: "absent" as const })),
      blocking: [{ kind: "methodology-not-recognized", noneFound: true, governing: [] }],
    };
    const out = await invoke([], { status: "inspected", root: "/p", inspection: none });
    expect(out.code).toBe(1);
    expect(out.stderr).toBe(
      `rdd: error: adoption refused because of 1 blocking finding
  no RDD methodology was found: none of the bundled methodology's governing documents exists. A new project is started with "rdd init".
Nothing was changed.
`,
    );
  });

  it("a manifest that appeared after the examination uses init's text, and a conflict at the manifest file lists its path", async () => {
    const appeared: AdoptionInspection = {
      ...base,
      blocking: [{ kind: "manifest-path", conflicts: [{ path: ".rdd/manifest.json", type: "file", conflict: { reason: "cannot-examine", detail: "EEXIST" }, appeared: true }, { path: ".rdd/manifest.json", type: "file", conflict: { reason: "case-variant", detail: "Manifest.json" } }] }],
    };
    const out = await invoke([], { status: "inspected", root: "/p", inspection: appeared });
    expect(out.stderr).toContain("    .rdd/manifest.json: an entry appeared at this path after planning (EEXIST)\n");
    expect(out.stderr).toContain('    .rdd/manifest.json: an entry differing only by letter case exists: "Manifest.json"\n');
  });
});

describe("a confirmed adoption (FR-003, FR-010, FR-018, AC-003)", () => {
  const adopted = (inspection: AdoptionInspection, leftovers: { path: string; reason: string }[] = []): AdoptionResult => ({
    status: "adopted",
    root: "/p",
    inspection,
    created: [".rdd/", ".rdd/manifest.json"],
    leftovers,
  });

  it("lists what was created, recorded and not managed, then the statement and the summary", async () => {
    const out = await invoke(["--confirm"], adopted(base));
    expect(out.code).toBe(0);
    expect(out.stdout).toBe(
      `${HEADER}${RESOURCE_ROWS}${STRUCTURE_ROWS}Created:
  .rdd/
  .rdd/manifest.json
Recorded:
  DEVELOPMENT_METHODOLOGY.md
Not managed:
  AGENTS.md
  PRODUCT_METHODOLOGY.md
  TEST_METHODOLOGY.md
${MANAGED_STATEMENT}
Adopted: 1 resource recorded as identical to the bundled methodology 2.0.0; 3 not managed.
`,
    );
    expect(out.stderr).toBe("");
  });

  it("attributes integration entries, names the selected integrations, and words the nothing-verified note in the past tense", async () => {
    const inspection: AdoptionInspection = {
      ...base,
      integrations: [
        {
          id: "claude-code",
          files: [file(".claude/skills/rdd-fix/SKILL.md", "skill", "identical", { integration: "claude-code" }), file("CLAUDE.md", "template", "customized", { integration: "claude-code" })],
        },
      ],
    };
    const out = await invoke(["--confirm", "--agent", "claude-code"], adopted(inspection));
    expect(out.stdout).toContain("Recorded:\n  DEVELOPMENT_METHODOLOGY.md\n  .claude/skills/rdd-fix/SKILL.md (claude-code)\n");
    expect(out.stdout).toContain("Not managed:\n  AGENTS.md\n  PRODUCT_METHODOLOGY.md\n  TEST_METHODOLOGY.md\n  CLAUDE.md (claude-code)\n");
    expect(out.stdout.trim().split("\n").at(-1)).toBe("Adopted with integration claude-code: 2 resources recorded as identical to the bundled methodology 2.0.0; 4 not managed.");

    const empty: AdoptionInspection = { ...base, integrations: [{ id: "claude-code", files: [file("CLAUDE.md", "template", "absent", { integration: "claude-code" })] }] };
    const emptyOut = await invoke(["--confirm", "--agent", "claude-code"], adopted(empty));
    expect(emptyOut.stdout).toContain("Integration claude-code: no file is identical, so it is recorded with no resources;");
  });

  it("warns on stderr about a temporary file that remains, and still succeeds", async () => {
    const out = await invoke(["--confirm"], adopted(base, [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }]));
    expect(out.code).toBe(0);
    expect(out.stderr).toBe('rdd: warning: the temporary file ".rdd/init-0123456789abcdef.tmp" could not be removed: cannot be removed (EACCES); it is not part of the project\n');
  });
});

describe("initialized, failed and interrupted outcomes (FR-016, FR-019)", () => {
  it("already initialized: adopt's wording, exit 0; with --agent the refusal of init's message, exit 1", async () => {
    const result: AdoptionResult = { status: "already-initialized", root: "/p", methodologyVersion: "2.0.0" };
    for (const args of [[], ["--confirm"]]) {
      const out = await invoke(args, result);
      expect(out).toMatchObject({ code: 0, stderr: "", stdout: "Project root: /p\nAlready initialized with methodology 2.0.0. Nothing was changed: rdd adopt does not update or verify an initialized project.\n" });
    }
    const refused = await invoke(["--agent", "claude-code"], result);
    expect(refused).toMatchObject({ code: 1, stdout: "", stderr: "rdd: error: the project is already initialized; adding integrations to an initialized project is not supported. Nothing was changed.\n" });
  });

  it("a failure before the commit point: the error, what this run created, and the way to recover", async () => {
    const failed = (created: string[], leftovers: { path: string; reason: string }[] = []): AdoptionResult => ({
      status: "failed",
      root: "/p",
      failure: { path: ".rdd", reason: "permission denied (EACCES)" },
      created,
      leftovers,
    });
    const nothing = await invoke(["--confirm"], failed([]));
    expect(nothing).toMatchObject({
      code: 1,
      stdout: "",
      stderr: 'rdd: error: cannot create ".rdd": permission denied (EACCES)\nNothing was created.\nNo manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.\n',
    });
    const some = await invoke(["--confirm"], failed([".rdd/"], [{ path: ".rdd/init-0.tmp", reason: "cannot be removed (EACCES)" }]));
    expect(some.stderr).toBe(
      'rdd: error: cannot create ".rdd": permission denied (EACCES)\nCreated before the failure:\n  .rdd/\nTemporary files that could not be removed:\n  .rdd/init-0.tmp: cannot be removed (EACCES)\nNo manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.\n',
    );
  });

  it("an interruption of a confirmed run lists what was created; of a report, only that nothing changed; both exit 130", async () => {
    const confirmed = await invoke(["--confirm"], { status: "interrupted", root: "/p", confirm: true, created: [".rdd/"], leftovers: [] });
    expect(confirmed).toMatchObject({
      code: 130,
      stdout: "",
      stderr: 'rdd: error: adoption was interrupted\nCreated before the interruption:\n  .rdd/\nNo manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.\n',
    });
    const nothing = await invoke(["--confirm"], { status: "interrupted", root: "/p", confirm: true, created: [], leftovers: [] });
    expect(nothing.stderr).toBe('rdd: error: adoption was interrupted\nNothing was created.\nNo manifest was written by this run. Run "rdd adopt --confirm" again after resolving the cause.\n');
    const report = await invoke([], { status: "interrupted", root: "/p", confirm: false, created: [], leftovers: [] });
    expect(report).toMatchObject({ code: 130, stdout: "", stderr: "rdd: error: adoption was interrupted\nNothing was changed.\n" });
  });
});
