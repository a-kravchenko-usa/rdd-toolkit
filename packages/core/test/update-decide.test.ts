import { describe, expect, it } from "vitest";
import type { UnverifiableReason } from "../src/initialization/adoption-types.js";
import { decide } from "../src/update/decide.js";
import type { EntryState, Recorded, Target } from "../src/update/decide.js";
import type { PlanRole } from "../src/update/types.js";

// Story 007, slice 4: the ordered decision rules (BR-3, BR-11, BR-12), by exhaustive enumeration.

type Kind = "governing" | "skill" | "template";
const KINDS: Kind[] = ["governing", "skill", "template"];
const OWNERS = ["core", "agent-a", "agent-b"];
const REASONS: UnverifiableReason[] = [
  { kind: "symbolic" },
  { kind: "wrong-type" },
  { kind: "case-variant", name: "alpha.md" },
  { kind: "cannot-examine", code: "EACCES" },
  { kind: "cannot-read", code: "EIO" },
  { kind: "parent", path: "dir" },
];

const roles: PlanRole[] = OWNERS.flatMap((owner) => KINDS.map((kind) => ({ owner, kind })));
const sameRole = (a: PlanRole, b: PlanRole): boolean => a.owner === b.owner && a.kind === b.kind;

interface Case {
  recorded: Recorded | undefined;
  target: Target;
  state: EntryState;
  targetEqualsRecord: boolean;
}

function allCases(): Case[] {
  const cases: Case[] = [];
  for (const targetRole of roles) {
    // Recorded: none, or any role, whose bytes equal or differ from the target's.
    const records: Array<{ recorded: Recorded | undefined; same: boolean }> = [{ recorded: undefined, same: false }];
    for (const role of roles) {
      for (const same of [true, false]) {
        records.push({ recorded: { role, size: 10, sha256: same ? "a".repeat(64) : "b".repeat(64) }, same });
      }
    }
    for (const { recorded, same } of records) {
      const target: Target = { role: targetRole, size: 10, sha256: "a".repeat(64) };
      const states: EntryState[] = [{ kind: "absent" }, ...REASONS.map((detail): EntryState => ({ kind: "unverifiable", detail }))];
      // A readable file: equal to the target, to the record, to both (only when the record equals the target), or to neither.
      states.push({ kind: "file", equalsTarget: true, equalsRecord: same });
      states.push({ kind: "file", equalsTarget: false, equalsRecord: recorded !== undefined && !same });
      states.push({ kind: "file", equalsTarget: false, equalsRecord: false });
      for (const state of states) cases.push({ recorded, target, state, targetEqualsRecord: same });
    }
  }
  return cases;
}

describe("decide: totality and invariants over every combination (AC-005, AC-026, BR-12)", () => {
  const cases = allCases();

  it("covers every combination of recorded or not, owner, kind, target equal to the record or not, and entry state", () => {
    expect(cases.length).toBeGreaterThan(1500);
  });

  it("returns exactly one action with a reason for every combination, never retire and never an undefined outcome", () => {
    for (const c of cases) {
      const decision = decide(c);
      expect(["replace", "create", "current", "keep", "leave", "conflict"]).toContain(decision.action);
      expect(decision.reason.kind).toBeTruthy();
    }
  });

  it("rule 1: an absent entry is always created, recorded or not, whatever the roles", () => {
    for (const c of cases.filter((x) => x.state.kind === "absent")) expect(decide(c)).toEqual({ action: "create", reason: { kind: "absent" } });
  });

  it("rule 2: a file equal to the target is always current, whatever the record and the roles", () => {
    for (const c of cases.filter((x) => x.state.kind === "file" && x.state.equalsTarget)) expect(decide(c).action).toBe("current");
  });

  it("only a file equal to its record and different from the target is replaced, whether or not the role changes", () => {
    for (const c of cases) {
      const decision = decide(c);
      const equalsRecord = c.state.kind === "file" && c.state.equalsRecord;
      const equalsTarget = c.state.kind === "file" && c.state.equalsTarget;
      if (decision.action === "replace") {
        expect(c.recorded, "replace needs a record").toBeDefined();
        expect(equalsRecord && !equalsTarget).toBe(true);
      }
      if (c.recorded !== undefined && equalsRecord && !equalsTarget) expect(decision.action).toBe("replace");
    }
  });

  it("a modified file (equal to neither the record nor the target) is never replaced or recorded as current", () => {
    for (const c of cases.filter((x) => x.state.kind === "file" && !x.state.equalsRecord && !x.state.equalsTarget)) {
      expect(["replace", "current"]).not.toContain(decide(c).action);
    }
  });

  it("an entry that cannot be verified is never replaced or current", () => {
    for (const c of cases.filter((x) => x.state.kind === "unverifiable")) expect(["replace", "current"]).not.toContain(decide(c).action);
  });

  it("keep needs a record, an unchanged role and a target equal to the record; it never claims anything about the file", () => {
    for (const c of cases) {
      const decision = decide(c);
      if (decision.action === "keep") {
        expect(c.recorded).toBeDefined();
        expect(sameRole(c.recorded?.role as PlanRole, c.target.role)).toBe(true);
        expect(c.targetEqualsRecord).toBe(true);
        expect(["kept-differs", "kept-unverifiable"]).toContain(decision.reason.kind);
      }
      if (c.recorded !== undefined && sameRole(c.recorded.role, c.target.role) && c.targetEqualsRecord && c.state.kind !== "absent" && !(c.state.kind === "file" && c.state.equalsTarget)) {
        expect(decision.action).toBe("keep");
      }
    }
  });

  it("an unrecorded path is only ever created, current or left: never replaced, kept or a conflict", () => {
    for (const c of cases.filter((x) => x.recorded === undefined)) expect(["create", "current", "leave"]).toContain(decide(c).action);
  });

  it("a conflict needs a record, and is exactly: a modified governing document or skill, a role change with a file that is neither equal, or a replacement that cannot be verified", () => {
    for (const c of cases) {
      const decision = decide(c);
      if (c.recorded === undefined) continue;
      const roleChanged = !sameRole(c.recorded.role, c.target.role);
      const fileDiffers = c.state.kind === "file" && !c.state.equalsTarget && !c.state.equalsRecord;
      const unverifiable = c.state.kind === "unverifiable";
      let expected: boolean;
      if (c.state.kind === "absent" || (c.state.kind === "file" && c.state.equalsTarget)) expected = false;
      else if (roleChanged) expected = fileDiffers || unverifiable;
      else if (c.state.kind === "file" && c.state.equalsRecord) expected = false;
      else if (c.targetEqualsRecord) expected = false;
      else if (unverifiable) expected = true;
      else expected = c.recorded.role.kind !== "template";
      expect(decision.action === "conflict", JSON.stringify(c)).toBe(expected);
    }
  });

  it("BR-11: a role transition is never kept or left for a user's file, and never treated with template tolerance in either direction", () => {
    for (const c of cases) {
      if (c.recorded === undefined || sameRole(c.recorded.role, c.target.role)) continue;
      const decision = decide(c);
      const touched = c.state.kind === "unverifiable" || (c.state.kind === "file" && !c.state.equalsRecord && !c.state.equalsTarget);
      if (touched) expect(decision.action).toBe("conflict");
      if (c.state.kind === "file" && c.state.equalsRecord && !c.state.equalsTarget) expect(decision.reason.kind).toBe("role-changed-unmodified");
    }
  });
});

describe("decide: the ten rules of BR-3, row by row", () => {
  const T = (kind: Kind, owner = "core"): Target => ({ role: { owner, kind }, size: 5, sha256: "t".repeat(64) });
  const R = (kind: Kind, same: boolean, owner = "core"): Recorded => ({ role: { owner, kind }, size: 5, sha256: (same ? "t" : "r").repeat(64) });
  const file = (equalsTarget: boolean, equalsRecord: boolean): EntryState => ({ kind: "file", equalsTarget, equalsRecord });
  const link: EntryState = { kind: "unverifiable", detail: { kind: "symbolic" } };

  it.each(KINDS)("rules 1, 2, 5, 6, 9 for kind %s, role unchanged", (kind) => {
    expect(decide({ recorded: R(kind, false), target: T(kind), state: { kind: "absent" } }).action).toBe("create");
    expect(decide({ recorded: R(kind, false), target: T(kind), state: file(true, false) }).action).toBe("current");
    expect(decide({ recorded: R(kind, false), target: T(kind), state: file(false, true) })).toEqual({ action: "replace", reason: { kind: "unmodified" } });
    expect(decide({ recorded: R(kind, true), target: T(kind), state: file(false, false) })).toEqual({ action: "keep", reason: { kind: "kept-differs" } });
    expect(decide({ recorded: R(kind, true), target: T(kind), state: link })).toEqual({ action: "keep", reason: { kind: "kept-unverifiable", detail: { kind: "symbolic" } } });
    expect(decide({ recorded: R(kind, false), target: T(kind), state: link })).toEqual({ action: "conflict", reason: { kind: "cannot-replace", detail: { kind: "symbolic" } } });
  });

  it("rules 7 and 8: both the user and the methodology changed the file: a governing document or skill conflicts, a template is left", () => {
    expect(decide({ recorded: R("governing", false), target: T("governing"), state: file(false, false) })).toEqual({ action: "conflict", reason: { kind: "modified" } });
    expect(decide({ recorded: R("skill", false), target: T("skill"), state: file(false, false) })).toEqual({ action: "conflict", reason: { kind: "modified" } });
    expect(decide({ recorded: R("template", false), target: T("template"), state: file(false, false) })).toEqual({ action: "leave", reason: { kind: "customized-template" } });
  });

  it("rule 10: an unrecorded different file or entry that cannot be verified is left", () => {
    expect(decide({ recorded: undefined, target: T("template"), state: file(false, false) })).toEqual({ action: "leave", reason: { kind: "unrecorded-differs" } });
    expect(decide({ recorded: undefined, target: T("template"), state: link })).toEqual({ action: "leave", reason: { kind: "unrecorded-unverifiable", detail: { kind: "symbolic" } } });
  });

  it("rules 3 and 4: a role change with an unmodified file is replaced, with a modified or unverifiable one it conflicts", () => {
    const from = R("template", false);
    expect(decide({ recorded: from, target: T("governing"), state: file(false, true) }).action).toBe("replace");
    expect(decide({ recorded: from, target: T("governing"), state: file(false, false) })).toEqual({
      action: "conflict",
      reason: { kind: "role-changed", from: { owner: "core", kind: "template" }, to: { owner: "core", kind: "governing" } },
    });
    expect(decide({ recorded: from, target: T("governing"), state: link })).toMatchObject({ action: "conflict", reason: { kind: "role-changed", detail: { kind: "symbolic" } } });
    // The owner changes: core to an integration, and between integrations.
    expect(decide({ recorded: R("skill", false), target: T("skill", "agent-a"), state: file(false, false) }).action).toBe("conflict");
    expect(decide({ recorded: R("skill", false, "agent-a"), target: T("skill", "agent-b"), state: file(false, true) }).action).toBe("replace");
  });

  it("rule 2 precedes the role rules: a file already equal to the target is current with the target's role", () => {
    expect(decide({ recorded: R("template", false), target: T("governing"), state: file(true, false) }).action).toBe("current");
  });

  it("an edited template stays the user's even when the target is also a template; a former governing document that becomes a template conflicts if edited", () => {
    expect(decide({ recorded: R("template", false), target: T("template"), state: file(false, false) }).action).toBe("leave");
    expect(decide({ recorded: R("governing", false), target: T("template"), state: file(false, false) }).action).toBe("conflict");
  });
});
