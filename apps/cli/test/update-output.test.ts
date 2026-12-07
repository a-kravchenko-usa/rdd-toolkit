import { describe, expect, it } from "vitest";
import type { PlanEntry, PlanReport, RunState, UpdateResult } from "@rdd-toolkit/core";
import {
  CLOSING_STATEMENT,
  REPLACEMENT_CONSEQUENCES,
  conflictsMessage,
  confirmationHint,
  downgradeMessage,
  exclusivityMessage,
  failureMessage,
  integrationUnregisteredMessage,
  interruptionMessage,
  lockNotice,
  operationalFailureMessage,
  planDiffersMessage,
  renderPreview,
  renderRefusedReport,
  renderUpToDate,
  renderUpdated,
  runStateLines,
  updatedWarnings,
} from "../src/commands/update-output.js";

// Story 007, slice 7: the exact wording of every outcome of `rdd update` (plan PD-7; AC-020, AC-031).

type Of<S extends UpdateResult["status"]> = Extract<UpdateResult, { status: S }>;

const ROOT = "/work/project";
const ID = "0123456789abcdef".repeat(4);
const CLEAN: RunState = { lock: { status: "released" }, leftovers: [] };

const entries: PlanEntry[] = [
  { path: ".agent/skills/new/SKILL.md", kind: "skill", origin: "bundle", integration: "test-agent", action: "create", reason: { kind: "absent" } },
  { path: "Alpha.md", kind: "governing", origin: "core", action: "replace", reason: { kind: "unmodified" }, replacement: { mode: 0o600, otherLinks: true } },
  { path: "Beta.md", kind: "template", origin: "core", action: "leave", reason: { kind: "customized-template" } },
  { path: "Gamma.md", kind: "template", origin: "core", action: "current", reason: { kind: "equals-target" } },
  { path: "Notes.md", kind: "template", origin: "adapter", integration: "test-agent", action: "keep", reason: { kind: "kept-differs" } },
  { path: "old/skill/SKILL.md", kind: "skill", origin: "recorded", integration: "test-agent", action: "retire", reason: { kind: "retired" } },
];
const report: PlanReport = {
  root: ROOT,
  projectVersion: "1.0.0",
  bundledVersion: "2.0.0",
  entries,
  directories: [
    { path: ".agent", neededFor: ".agent/skills/new/SKILL.md", parent: "exists" },
    { path: ".agent/skills", neededFor: ".agent/skills/new/SKILL.md", parent: "created-by-this-plan" },
    { path: ".agent/skills/new", neededFor: ".agent/skills/new/SKILL.md", parent: "created-by-this-plan" },
  ],
  counts: { replace: 1, create: 1, current: 1, keep: 1, leave: 1, retire: 1, conflict: 0, directories: 3 },
  replacements: true,
};

describe("the preview (FR-007, FR-019, AC-020)", () => {
  it("prints the report, the closing statement, the identifier and the confirmation command, in exactly this form", () => {
    const text = renderPreview({ status: "previewed", identifier: ID, ...report }, false);
    expect(text).toBe(`Project root: /work/project
Methodology: project 1.0.0, bundled 2.0.0
Plan:
  .agent/                     directory                            create   needed for .agent/skills/new/SKILL.md
  .agent/skills/              directory                            create   needed for .agent/skills/new/SKILL.md
  .agent/skills/new/          directory                            create   needed for .agent/skills/new/SKILL.md
  .agent/skills/new/SKILL.md  skill (test-agent)                   create   nothing exists at this path
  Alpha.md                    governing                            replace  unmodified since it was recorded; the bundled file differs; permission bits 0600 are kept; it has other hard links, which keep the old content
  Beta.md                     template                             leave    customized template: differs from its record and from the bundled file
  Gamma.md                    template                             current  already equal to the bundled file
  Notes.md                    template (test-agent, adapter file)  keep     differs from its record; the methodology file did not change, so its existing record is kept; nothing is claimed about the current file
  old/skill/SKILL.md          skill (test-agent)                   retire   no longer part of the methodology; management ends; not examined; no deletion is performed
Counts: 1 replace, 1 create, 1 current, 1 keep, 1 leave, 1 retire, 0 conflict, 3 directories to create
${REPLACEMENT_CONSEQUENCES}
Not managed after the update:
  Beta.md  leave
  old/skill/SKILL.md  retire
${CLOSING_STATEMENT.join("\n")}
Plan identifier: ${ID}
To apply exactly this plan, run: rdd update --confirm ${ID}
Report only: nothing was changed.
`);
  });

  it("states the consequences of a replacement only when a file is replaced, and shows the lock notice without guessing", () => {
    const quiet = renderPreview({ status: "previewed", identifier: ID, ...report, replacements: false, lockObserved: ".rdd/update.lock" }, false);
    expect(quiet).not.toContain(REPLACEMENT_CONSEQUENCES);
    expect(quiet).toContain('Note: ".rdd/update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".\n');
    expect(quiet).not.toMatch(/running|stale|left behind|crash/i);
  });
});

describe("the confirmation command (FR-007, PC-8, AC-031)", () => {
  it("has four forms: no --cwd, a plain root, a root with a quote, and a root the display escaping changes", () => {
    expect(confirmationHint("/work/project", ID, false)).toBe(`To apply exactly this plan, run: rdd update --confirm ${ID}`);
    expect(confirmationHint("/work/project", ID, true)).toBe(`To apply exactly this plan, run: rdd update --cwd '/work/project' --confirm ${ID}`);
    expect(confirmationHint("/work/it's here", ID, true)).toBe(`To apply exactly this plan, run: rdd update --cwd '/work/it'\\''s here' --confirm ${ID}`);
    expect(confirmationHint("/work/new\nline", ID, true)).toBe(`To apply exactly this plan, run "rdd update --confirm ${ID}" with --cwd set to the project root shown above.`);
    expect(confirmationHint("/work/back\\slash", ID, true)).toBe(`To apply exactly this plan, run "rdd update --confirm ${ID}" with --cwd set to the project root shown above.`);
    // Without --cwd no second absolute path is printed, whatever the root.
    expect(confirmationHint("/work/it's here", ID, false)).not.toContain("/work");
  });
});

describe("conflicts (stderr) and the plan of a refusal (stdout)", () => {
  const conflict: PlanEntry = { path: "Alpha.md", kind: "governing", origin: "core", action: "conflict", reason: { kind: "modified" } };
  const refused: Of<"refused"> = {
    status: "refused",
    conflicts: [conflict],
    ...report,
    entries: [conflict],
    directories: [],
    counts: { replace: 0, create: 0, current: 0, keep: 0, leave: 0, retire: 0, conflict: 1, directories: 0 },
    replacements: false,
  };

  it("prints the plan with the conflict row and no identifier, then the refusal with the conflict and the run state", () => {
    const text = renderRefusedReport(refused);
    expect(text).toContain("  Alpha.md  governing  conflict  modified: differs from its record and from the bundled file\n");
    expect(text).not.toContain("Plan identifier");
    expect(conflictsMessage(refused)).toBe("update refused because of 1 conflict(s)\n  Alpha.md: modified: differs from its record and from the bundled file\nNothing was changed.");
  });

  it("never says `Nothing was changed.` while something of the run remains", () => {
    const left: RunState = { lock: { status: "left", code: "EACCES" }, leftovers: [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }] };
    const message = conflictsMessage({ ...refused, runState: left });
    expect(message).not.toContain("Nothing was changed.");
    expect(message).toBe(
      [
        "update refused because of 1 conflict(s)",
        "  Alpha.md: modified: differs from its record and from the bundled file",
        "No methodology file and no manifest was changed.",
        "Left in place:",
        "  .rdd/init-0123456789abcdef.tmp  cannot be removed (EACCES)",
        "  .rdd/update.lock  the lock could not be released: EACCES",
      ].join("\n"),
    );
  });
});

describe("the other refusals (stderr)", () => {
  it("lock present", () => {
    const message = exclusivityMessage({ status: "exclusivity-refused", root: ROOT, reason: { kind: "present", name: ".rdd/update.lock" }, runState: CLEAN });
    expect(message).toBe(
      [
        'a confirmed update cannot start because ".rdd/update.lock" exists',
        "It may belong to an update that is running now, or remain from an earlier update or from someone else; the Toolkit cannot tell which.",
        'If you are sure that no "rdd update" is running for this project, remove ".rdd/update.lock" yourself, then run "rdd update" to review what remains.',
        "Nothing was changed.",
      ].join("\n"),
    );
  });

  it("lock unavailable", () => {
    expect(exclusivityMessage({ status: "exclusivity-refused", root: ROOT, reason: { kind: "unavailable", code: "EROFS" }, runState: CLEAN })).toBe(
      'exclusive access for the update cannot be established: ".rdd/update.lock" cannot be created (EROFS)\nNothing was changed.',
    );
  });

  it("plan differs, operational failure, downgrade and unregistered integration, with and without run state", () => {
    expect(planDiffersMessage({ status: "plan-differs", root: ROOT, runState: CLEAN })).toBe('the current update plan differs from the reviewed plan; run "rdd update" to review it again\nNothing was changed.');
    expect(operationalFailureMessage({ status: "operational-failure", root: ROOT, message: "the bundled methodology cannot be used: broken", runState: CLEAN })).toBe("the bundled methodology cannot be used: broken\nNothing was changed.");
    expect(downgradeMessage({ status: "downgrade-refused", root: ROOT, projectVersion: "3.0.0", bundledVersion: "2.0.0", runState: CLEAN })).toBe(
      "the project records methodology 3.0.0, which is later than the bundled methodology 2.0.0; an update never downgrades. Nothing was changed.",
    );
    const left: RunState = { lock: { status: "vanished" }, leftovers: [] };
    expect(downgradeMessage({ status: "downgrade-refused", root: ROOT, projectVersion: "3.0.0", bundledVersion: "2.0.0", runState: left })).toBe(
      "the project records methodology 3.0.0, which is later than the bundled methodology 2.0.0; an update never downgrades.\nNo methodology file and no manifest was changed.\nLeft in place:\n  .rdd/update.lock  it was no longer present when the run ended",
    );
    expect(integrationUnregisteredMessage({ status: "integration-unregistered", root: ROOT, integration: "other-agent" })).toBe(
      'the project records the integration "other-agent", and this Toolkit has no adapter for it, so the update cannot proceed. Nothing was changed.',
    );
  });
});

describe("up to date", () => {
  it("states it and, when the listing showed coordination state, the notice", () => {
    expect(renderUpToDate({ status: "up-to-date", root: ROOT, version: "2.0.0" })).toBe("Project root: /work/project\nAlready up to date with methodology 2.0.0. Nothing was changed.\n");
    expect(renderUpToDate({ status: "up-to-date", root: ROOT, version: "2.0.0", lockObserved: ".rdd/Update.lock" })).toBe(
      'Project root: /work/project\nAlready up to date with methodology 2.0.0. Nothing was changed.\nNote: ".rdd/Update.lock" exists. A confirmed update will be refused while it exists; see "rdd update --help".\n',
    );
  });
});

describe("a confirmed update", () => {
  const updated: Of<"updated"> = {
    status: "updated",
    identifier: ID,
    changed: { directories: [".agent", ".agent/skills", ".agent/skills/new"], replaced: ["Alpha.md"], created: [".agent/skills/new/SKILL.md"] },
    ...report,
    runState: CLEAN,
  };

  it("prints the report, what was changed, the closing statement and the summary", () => {
    const text = renderUpdated(updated);
    expect(text).toContain("Changed:\n  .agent/                     created\n  .agent/skills/              created\n  .agent/skills/new/          created\n  .agent/skills/new/SKILL.md  created\n  Alpha.md                    replaced\n  .rdd/manifest.json          replaced\n");
    expect(text.endsWith(`${CLOSING_STATEMENT.join("\n")}\nUpdated: methodology 1.0.0 to 2.0.0: 1 replaced, 1 created, 1 current, 1 kept, 2 not managed.\n`)).toBe(true);
    expect(text).not.toContain("Plan identifier");
    expect(updatedWarnings(CLEAN)).toBe("");
  });

  it("warns, on stderr and without failing, about what could not be removed after the commit point", () => {
    const left: RunState = { lock: { status: "left", code: "EBUSY" }, leftovers: [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }] };
    expect(updatedWarnings(left)).toBe(
      'rdd: warning: the temporary file ".rdd/init-0123456789abcdef.tmp" could not be removed: cannot be removed (EACCES); it is not part of the project\nrdd: warning: ".rdd/update.lock" could not be released: EBUSY; remove it yourself once no update is running\n',
    );
  });
});

describe("failure and interruption (FR-013 item 6, FR-014)", () => {
  const changed = { directories: [".agent"], replaced: ["Alpha.md"], created: [] };

  it("a failure after changes lists them, says the manifest was not written and that the files may be a mix of versions", () => {
    expect(failureMessage({ status: "failed", root: ROOT, failure: { path: "Beta.md", reason: "the file changed after it was verified" }, changed, runState: CLEAN })).toBe(
      [
        'cannot update "Beta.md": the file changed after it was verified',
        "Changed before the failure:",
        "  .agent/  created",
        "  Alpha.md  replaced",
        "The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.",
        'Run "rdd update" again to review what remains.',
      ].join("\n"),
    );
  });

  it("a failure before any change says Nothing was changed. only if nothing remains", () => {
    const none = { directories: [], replaced: [], created: [] };
    expect(failureMessage({ status: "failed", root: ROOT, failure: { path: "Alpha.md", reason: "its permissions cannot be preserved" }, changed: none, runState: CLEAN })).toBe(
      'cannot update "Alpha.md": its permissions cannot be preserved\nNothing was changed.\nRun "rdd update" again to review what remains.',
    );
    const left: RunState = { lock: { status: "released" }, leftovers: [{ path: ".rdd/init-0123456789abcdef.tmp", reason: "cannot be removed (EACCES)" }] };
    expect(failureMessage({ status: "failed", root: ROOT, failure: { path: "Alpha.md", reason: "its permissions cannot be preserved" }, changed: none, runState: left })).toBe(
      [
        'cannot update "Alpha.md": its permissions cannot be preserved',
        "No methodology file and no manifest was changed.",
        "Left in place:",
        "  .rdd/init-0123456789abcdef.tmp  cannot be removed (EACCES)",
        'Run "rdd update" again to review what remains.',
      ].join("\n"),
    );
  });

  it("an interruption lists what the run changed; an interrupted report changed nothing", () => {
    expect(interruptionMessage({ status: "interrupted", root: ROOT, changed, runState: CLEAN })).toBe(
      [
        "update was interrupted",
        "Changed before the interruption:",
        "  .agent/  created",
        "  Alpha.md  replaced",
        "The project's methodology files may be a mix of versions until the update is completed. This run wrote no manifest.",
        'Run "rdd update" again to review what remains.',
      ].join("\n"),
    );
    expect(interruptionMessage({ status: "interrupted", root: ROOT })).toBe("update was interrupted\nNothing was changed.");
  });
});

describe("escaping and the run-state lines (FR-019)", () => {
  it("escapes every filesystem-derived value so that each diagnostic is one line", () => {
    const hostile = "a\nb\u001b[31m\\c";
    const message = failureMessage({ status: "failed", root: ROOT, failure: { path: hostile, reason: "x\ny" }, changed: { directories: [], replaced: [hostile], created: [] }, runState: CLEAN });
    const controls = (text: string): number => [...text].filter((char) => (char.codePointAt(0) ?? 0) <= 0x1f && char !== "\n").length;
    expect(controls(message)).toBe(0);
    expect(message).toContain('cannot update "a\\u000ab\\u001b[31m\\\\c": x\\u000ay');
    expect(lockNotice("a\nb")).toBe('Note: "a\\u000ab" exists. A confirmed update will be refused while it exists; see "rdd update --help".');
  });

  it("claims nothing was changed only when nothing was changed and nothing remains", () => {
    expect(runStateLines(undefined, false)).toEqual(["Nothing was changed."]);
    expect(runStateLines(CLEAN, false)).toEqual(["Nothing was changed."]);
    expect(runStateLines(CLEAN, true)).toEqual([]);
    expect(runStateLines({ lock: { status: "changed" }, leftovers: [] }, false)).toEqual([
      "No methodology file and no manifest was changed.",
      "Left in place:",
      "  .rdd/update.lock  it is not the state this run established; it was left in place",
    ]);
  });
});
