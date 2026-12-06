import { describe, expect, it } from "vitest";
import type { InitializationPlanEntry } from "@rdd-toolkit/core";
import { conflictText, failureMessage, hasConflicts, interruptionMessage, leftoverWarnings, refusalMessage, renderAlreadyInitialized, renderInitialized, renderPreview } from "../src/commands/init-output.js";

const create = (path: string, type: "file" | "directory" = "file"): InitializationPlanEntry => ({ path, type, action: "create" });
const unchanged = (path: string, type: "file" | "directory" = "file"): InitializationPlanEntry => ({ path, type, action: "unchanged" });
const conflict = (path: string, type: "file" | "directory", reason: InitializationPlanEntry["conflict"]): InitializationPlanEntry => ({
  path,
  type,
  action: "conflict",
  ...(reason === undefined ? {} : { conflict: reason }),
});

describe("conflict texts (plan §4)", () => {
  it("covers every reason, for files and directories", () => {
    expect(conflictText({ reason: "different-content" }, "file")).toBe("a file with different content exists");
    expect(conflictText({ reason: "symbolic" }, "file")).toBe("a symbolic link exists");
    expect(conflictText({ reason: "wrong-type" }, "file")).toBe("a directory or other non-file exists where a file is planned");
    expect(conflictText({ reason: "wrong-type" }, "directory")).toBe("a file or other non-directory exists where a directory is planned");
    expect(conflictText({ reason: "case-variant", detail: "Knowledge" }, "directory")).toBe('an entry differing only by letter case exists: "Knowledge"');
    expect(conflictText({ reason: "case-variant" }, "file")).toBe("an entry differing only by letter case exists");
    expect(conflictText({ reason: "cannot-examine", detail: "EACCES" }, "file")).toBe("cannot be examined (EACCES)");
  });

  it("quotes a case-variant name safely", () => {
    expect(conflictText({ reason: "case-variant", detail: 'a"b\n' }, "file")).toBe('an entry differing only by letter case exists: "a\\"b\\n"');
  });
});

describe("preview", () => {
  const clean = {
    status: "previewed" as const,
    root: "/tmp/project",
    methodologyVersion: "1.0.0",
    plan: [create(".rdd", "directory"), create(".rdd/manifest.json"), create("AGENTS.md"), unchanged("knowledge", "directory"), create("knowledge/fundamental", "directory")],
  };

  it("matches the golden text for a clean plan: directories end in a slash, columns align", () => {
    expect(renderPreview(clean)).toBe(`Project root: /tmp/project
Plan:
  create     .rdd/
  create     .rdd/manifest.json
  create     AGENTS.md
  unchanged  knowledge/
  create     knowledge/fundamental/
Dry run: no changes were made (4 to create, 1 unchanged, 0 conflicts).
`);
  });

  it("shows conflicts with their reasons, and singular and plural counts", () => {
    const one = renderPreview({ ...clean, plan: [create("a"), conflict("AGENTS.md", "file", { reason: "different-content" })] });
    expect(one).toContain("  conflict   AGENTS.md: a file with different content exists\n");
    expect(one.endsWith("Dry run: no changes were made (1 to create, 0 unchanged, 1 conflict).\n")).toBe(true);
    const two = renderPreview({ ...clean, plan: [conflict("a", "file", { reason: "symbolic" }), conflict("b/", "file", { reason: "symbolic" })] });
    expect(two.endsWith("(0 to create, 0 unchanged, 2 conflicts).\n")).toBe(true);
  });

  it("never says that the real run will succeed", () => {
    expect(renderPreview(clean)).not.toMatch(/will succeed|would succeed|ready/i);
  });

  it("is plain text: no ANSI sequences, one trailing newline", () => {
    const text = renderPreview(clean);
    // eslint-disable-next-line no-control-regex
    expect(text).not.toMatch(/\u001b/);
    expect(text.endsWith("\n")).toBe(true);
    expect(text.endsWith("\n\n")).toBe(false);
  });
});

describe("refusal", () => {
  const plan = [
    create("a"),
    conflict("AGENTS.md", "file", { reason: "different-content" }),
    conflict("knowledge", "directory", { reason: "case-variant", detail: "Knowledge" }),
  ];

  it("lists every conflict in plan order, identical wording for preview and real run", () => {
    expect(refusalMessage(plan)).toBe(`initialization refused because of 2 conflicts; nothing was changed
  AGENTS.md: a file with different content exists
  knowledge/: an entry differing only by letter case exists: "Knowledge"`);
  });

  it("uses the singular for one conflict", () => {
    expect(refusalMessage([conflict("x", "file", { reason: "symbolic" })]).split("\n")[0]).toBe("initialization refused because of 1 conflict; nothing was changed");
  });

  it("detects conflicts", () => {
    expect(hasConflicts(plan)).toBe(true);
    expect(hasConflicts([create("a"), unchanged("b")])).toBe(false);
  });
});

describe("already initialized", () => {
  it("names the recorded methodology version and says nothing was changed", () => {
    expect(renderAlreadyInitialized({ status: "already-initialized", root: "/tmp/project", methodologyVersion: "2.0.1" })).toBe(
      "Project root: /tmp/project\nAlready initialized with methodology 2.0.1. Nothing was changed: rdd init does not update or verify an initialized project.\n",
    );
  });
});

describe("success report", () => {
  it("lists created and unchanged entries in the given order, then the total", () => {
    expect(
      renderInitialized({
        status: "initialized",
        root: "/tmp/project",
        methodologyVersion: "1.0.0",
        created: [".rdd/", ".rdd/manifest.json", "AGENTS.md", "knowledge/fundamental/"],
        unchanged: ["knowledge/"],
        leftovers: [],
        integrationPaths: {},
      }),
    ).toBe(`Project root: /tmp/project
Created:
  .rdd/
  .rdd/manifest.json
  AGENTS.md
  knowledge/fundamental/
Unchanged:
  knowledge/
Initialized with methodology 1.0.0: 4 created, 1 unchanged.
`);
  });

  it("omits an empty section", () => {
    const text = renderInitialized({ status: "initialized", root: "/r", methodologyVersion: "1.0.0", created: ["a"], unchanged: [], leftovers: [], integrationPaths: {} });
    expect(text).toBe("Project root: /r\nCreated:\n  a\nInitialized with methodology 1.0.0: 1 created, 0 unchanged.\n");
    expect(text).not.toContain("Unchanged:");
  });

  it("never says that no manifest was written", () => {
    expect(renderInitialized({ status: "initialized", root: "/r", methodologyVersion: "1.0.0", created: ["a"], unchanged: [], leftovers: [], integrationPaths: {} })).not.toMatch(/no manifest/i);
  });
});

describe("failure while applying", () => {
  const failed = (created: string[], leftovers: Array<{ path: string; reason: string }> = []) => ({
    status: "failed" as const,
    root: "/tmp/project",
    failure: { path: "AGENTS.md", reason: "permission denied (EACCES)" },
    created,
    leftovers,
    integrationPaths: {},
  });

  it("names the path and reason, lists what was created, and says that this run wrote no manifest", () => {
    expect(failureMessage(failed([".rdd/", "knowledge/"]))).toBe(`cannot create "AGENTS.md": permission denied (EACCES)
Created before the failure:
  .rdd/
  knowledge/
No manifest was written by this run. Run "rdd init" again after resolving the cause.`);
  });

  it("says that nothing was created, with no list, when nothing was", () => {
    expect(failureMessage(failed([]))).toBe(`cannot create "AGENTS.md": permission denied (EACCES)
Nothing was created.
No manifest was written by this run. Run "rdd init" again after resolving the cause.`);
  });

  it("adds the block of temporary files that could not be removed after the created list", () => {
    expect(failureMessage(failed(["a"], [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }]))).toBe(`cannot create "AGENTS.md": permission denied (EACCES)
Created before the failure:
  a
Temporary files that could not be removed:
  .rdd/init-0123456789abcdef.tmp: cannot be removed (EACCES)
No manifest was written by this run. Run "rdd init" again after resolving the cause.`);
  });
});

describe("interruption before the commit point", () => {
  it("reports the interruption, what was created, and how to complete the initialization", () => {
    expect(interruptionMessage({ status: "interrupted", root: "/r", created: [".rdd/"], leftovers: [], integrationPaths: {} })).toBe(`initialization was interrupted
Created before the interruption:
  .rdd/
No manifest was written by this run. Run "rdd init" again to complete the initialization.`);
    expect(interruptionMessage({ status: "interrupted", root: "/r", created: [], leftovers: [], integrationPaths: {} })).toBe(`initialization was interrupted
Nothing was created.
No manifest was written by this run. Run "rdd init" again to complete the initialization.`);
  });
});

describe("leftover warnings after a successful initialization", () => {
  it("is one warning line per temporary file, and never claims that no manifest was written", () => {
    const text = leftoverWarnings([
      { path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" },
      { path: ".rdd/init-fedcba9876543210.tmp", reason: "a parent directory changed after planning" },
    ]);
    expect(text).toBe(
      'rdd: warning: the temporary file ".rdd/init-0123456789abcdef.tmp" could not be removed: cannot be removed (EACCES); it is not part of the project\n' +
        'rdd: warning: the temporary file ".rdd/init-fedcba9876543210.tmp" could not be removed: a parent directory changed after planning; it is not part of the project\n',
    );
    expect(text).not.toMatch(/no manifest/i);
    expect(leftoverWarnings([])).toBe("");
  });
});

describe("integration attribution (FR-010, AC-006)", () => {
  const owned = (entry: InitializationPlanEntry, integration = "claude-code"): InitializationPlanEntry => ({ ...entry, integration });

  it("attributes integration entries in the preview, the summary names the integrations, core entries keep their form", () => {
    const plan = [
      owned(create(".claude", "directory")),
      owned(unchanged(".claude/skills", "directory")),
      create("AGENTS.md"),
      owned(conflict("CLAUDE.md", "file", { reason: "different-content" })),
    ];
    const one = renderPreview({ status: "previewed", root: "/r", methodologyVersion: "1.0.0", plan }, ["claude-code"]);
    expect(one).toBe(`Project root: /r
Plan:
  create     .claude/ (claude-code)
  unchanged  .claude/skills/ (claude-code)
  create     AGENTS.md
  conflict   CLAUDE.md (claude-code): a file with different content exists
Dry run with integration claude-code: no changes were made (2 to create, 1 unchanged, 1 conflict).
`);
    const two = renderPreview({ status: "previewed", root: "/r", methodologyVersion: "1.0.0", plan: [create("a")] }, ["zeta", "alpha"]);
    expect(two).toContain("Dry run with integrations alpha, zeta: no changes were made");
    expect(renderPreview({ status: "previewed", root: "/r", methodologyVersion: "1.0.0", plan: [create("a")] })).toContain("\nDry run: no changes were made");
  });

  it("attributes the refusal's conflict lines", () => {
    expect(refusalMessage([owned(conflict(".claude/skills/x/SKILL.md", "file", { reason: "different-content" })), conflict("AGENTS.md", "file", { reason: "symbolic" })])).toBe(
      `initialization refused because of 2 conflicts; nothing was changed
  .claude/skills/x/SKILL.md (claude-code): a file with different content exists
  AGENTS.md: a symbolic link exists`,
    );
  });

  it("attributes the created and unchanged lists of a success, and names the integration in the summary", () => {
    const text = renderInitialized(
      {
        status: "initialized",
        root: "/r",
        methodologyVersion: "2.0.0",
        created: [".claude/", ".claude/skills/", "AGENTS.md", "CLAUDE.md"],
        unchanged: [".claude/skills/rdd-fix/SKILL.md"],
        leftovers: [],
        integrationPaths: { ".claude/": "claude-code", ".claude/skills/": "claude-code", "CLAUDE.md": "claude-code", ".claude/skills/rdd-fix/SKILL.md": "claude-code" },
      },
      ["claude-code"],
    );
    expect(text).toBe(`Project root: /r
Created:
  .claude/ (claude-code)
  .claude/skills/ (claude-code)
  AGENTS.md
  CLAUDE.md (claude-code)
Unchanged:
  .claude/skills/rdd-fix/SKILL.md (claude-code)
Initialized with methodology 2.0.0 and integration claude-code: 4 created, 1 unchanged.
`);
  });

  it("attributes the lists in a failure and an interruption, and leaves temporary files unattributed", () => {
    const failed = failureMessage({
      status: "failed",
      root: "/r",
      failure: { path: "CLAUDE.md", reason: "no space left on device (ENOSPC)" },
      created: [".claude/", "AGENTS.md"],
      leftovers: [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }],
      integrationPaths: { ".claude/": "claude-code" },
    });
    expect(failed).toBe(`cannot create "CLAUDE.md": no space left on device (ENOSPC)
Created before the failure:
  .claude/ (claude-code)
  AGENTS.md
Temporary files that could not be removed:
  .rdd/init-0123456789abcdef.tmp: cannot be removed (EACCES)
No manifest was written by this run. Run "rdd init" again after resolving the cause.`);
    const interrupted = interruptionMessage({ status: "interrupted", root: "/r", created: [".claude/"], leftovers: [], integrationPaths: { ".claude/": "claude-code" } });
    expect(interrupted).toBe(`initialization was interrupted
Created before the interruption:
  .claude/ (claude-code)
No manifest was written by this run. Run "rdd init" again to complete the initialization.`);
  });

  it("is Story 003's text, byte for byte, when no integration is involved", () => {
    const core = {
      status: "initialized" as const,
      root: "/r",
      methodologyVersion: "1.0.0",
      created: ["AGENTS.md"],
      unchanged: [],
      leftovers: [],
      integrationPaths: {},
    };
    expect(renderInitialized(core)).toBe("Project root: /r\nCreated:\n  AGENTS.md\nInitialized with methodology 1.0.0: 1 created, 0 unchanged.\n");
  });
});
