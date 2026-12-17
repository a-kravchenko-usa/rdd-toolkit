import { describe, expect, it } from "vitest";
import { initialFacts } from "@rdd-toolkit/presentation/world";
import { reduceFacts } from "../../src/page/facts.js";
import type { Facts } from "@rdd-toolkit/presentation/world";

// Story v2/009, slice 2 (VC-05): the page's reducer of the `records` message. Pure; no browser.

const STAGES = ["Completed", "Completed", "Skipped", "In Progress", "Not Started", { no: "missing" }];
const read = (extra: Record<string, unknown> = {}) => ({
  type: "records",
  status: "read",
  development: false,
  versions: [{ path: "knowledge/ongoing/v2", status: "In Development", released: null, issues: { open: 2 }, blockers: { open: 1, unknownRows: "invalid" } }],
  stories: [{ path: "knowledge/ongoing/v2/stories/001-a", stages: STAGES, slices: [true, false, true] }],
  ...extra,
});

describe("the facts the page holds (FR-019, FR-021)", () => {
  it("is pending before any message", () => {
    expect(initialFacts()).toEqual({ kind: "pending" });
  });

  it("holds the versions and Stories of a `read` message by path", () => {
    const facts = reduceFacts(initialFacts(), read());
    expect(facts).toEqual({
      kind: "read",
      development: false,
      versions: { "knowledge/ongoing/v2": { status: "In Development", released: null, issues: { open: 2 }, blockers: { open: 1, unknownRows: "invalid" } } },
      stories: { "knowledge/ongoing/v2/stories/001-a": { stages: STAGES, slices: [true, false, true] } },
    });
  });

  it("holds `unsupported` and `failed`, and a later message replaces the facts wholly (nothing of the earlier value survives)", () => {
    let facts: Facts = reduceFacts(initialFacts(), read());
    facts = reduceFacts(facts, { type: "records", status: "failed" });
    expect(facts).toEqual({ kind: "failed" });
    facts = reduceFacts(facts, { type: "records", status: "unsupported" });
    expect(facts).toEqual({ kind: "unsupported" });
    facts = reduceFacts(facts, read({ stories: [] }));
    expect(facts).toMatchObject({ kind: "read", stories: {} });
  });

  it("accepts the reason classes as the only non-values", () => {
    const facts = reduceFacts(
      initialFacts(),
      read({ versions: [{ path: "v", status: { no: "unreadable" }, released: { no: "invalid" }, issues: { no: "ambiguous" }, blockers: { no: "missing" } }], stories: [{ path: "s", stages: Array(6).fill({ no: "invalid" }), slices: { no: "invalid" } }] }),
    );
    expect(facts).toMatchObject({ kind: "read", versions: { v: { status: { no: "unreadable" } } }, stories: { s: { slices: { no: "invalid" } } } });
  });

  it("holds a release date only as `YYYY-MM-DD`, the none mark as `null`, or a reason class (Story v2/011, FR-013)", () => {
    const released = (value: unknown) => {
      const facts = reduceFacts(initialFacts(), read({ versions: [{ path: "v", status: "Released", released: value, issues: { open: 0 }, blockers: { open: 0 } }] }));
      return facts.kind === "read" ? facts.versions["v"]?.released : facts.kind;
    };
    expect(released("2026-12-13")).toBe("2026-12-13");
    expect(released(null)).toBeNull();
    expect(released({ no: "missing" })).toEqual({ no: "missing" });
    expect(released("today")).toBe("pending");
  });

  it("keeps the previous facts when a message does not fit, and adopts nothing partly", () => {
    const before = reduceFacts(initialFacts(), read());
    const bad: unknown[] = [
      read({ status: "other" }),
      read({ development: "yes" }),
      read({ versions: [{ path: "v", status: "Shipped", released: null, issues: { open: 0 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: null, issues: { open: -1 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: null, issues: { open: 1.5 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: null, issues: { open: 1, extra: true }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: null, issues: { open: 1, unknownRows: "weird" }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "", status: "Released", released: null, issues: { open: 1 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", issues: { open: 0 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: "13-12-2026", issues: { open: 0 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: "2026-12-13 (early)", issues: { open: 0 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: 20261213, issues: { open: 0 }, blockers: { open: 0 } }] }),
      read({ versions: [{ path: "v", status: "Released", released: { no: "unsupported" }, issues: { open: 0 }, blockers: { open: 0 } }] }),
      read({ stories: [{ path: "s", stages: ["Completed"], slices: [] }] }),
      read({ stories: [{ path: "s", stages: ["Skipped", "Completed", "Completed", "Completed", "Completed", "Completed"], slices: [] }] }),
      read({ stories: [{ path: "s", stages: Array(6).fill("Completed"), slices: [true, "yes"] }] }),
      read({ stories: [{ path: "s", stages: Array(6).fill({ no: "unsupported" }), slices: [] }] }),
      { type: "records" },
      { type: "state", status: "read" },
      null,
      "records",
      42,
    ];
    for (const message of bad) expect(reduceFacts(before, message), JSON.stringify(message)?.slice(0, 80)).toBe(before);
  });

  it("allows `Skipped` only for the Sandbox row", () => {
    const rows = (index: number) => Array.from({ length: 6 }, (_, i) => (i === index ? "Skipped" : "Completed"));
    expect(reduceFacts(initialFacts(), read({ stories: [{ path: "s", stages: rows(2), slices: [] }] })).kind).toBe("read");
    expect(reduceFacts(initialFacts(), read({ stories: [{ path: "s", stages: rows(3), slices: [] }] })).kind).toBe("pending");
  });
});
