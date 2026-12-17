import { validateSnapshot } from "@rdd-toolkit/presentation/snapshot";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { World, factsOf } from "@rdd-toolkit/presentation/world";
import { initialRecords, pageSnapshot, reduceFacts, reduceRecords } from "../../src/page/facts.js";
import { initialObservation, reduce, viewOf } from "../../src/page/observation";
import type { ObservationView } from "../../src/page/observation";

// Story v3/005, Slice 7 (FR-011; AC-009): for the same observed state and records, the snapshot Studio's page builds and a consumer's equal
// snapshot produce identical static markup of the world. Also: the page's facts and the snapshot's `S2` rules are one decision.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const folder = (name: string, children: unknown[], indicator?: string) => ({ name, type: "directory", children, ...(indicator === undefined ? {} : { indicator }) });
const file = (name: string, indicator?: string) => ({ name, type: "file", size: 12, ...(indicator === undefined ? {} : { indicator }) });

/** The tree, with the modification indicator where `token` is given, as Studio's server sends it, and without it, as a consumer writes it. */
const tree = (token?: string) =>
  folder("knowledge", [
    folder("fundamental", [file("overview.md", token)], token),
    folder("ongoing", [folder("v1", [file("v1.md", token)], token), folder("v2", [file("ISSUES.md", token), folder("stories", [folder("001-lantern", [file("001-lantern.md", token)], token)], token), file("v2.md", token)], token)], token),
  ]);

const message = (v2: "In Development" | "Released") => ({
  type: "records",
  status: "read",
  development: false,
  versions: [
    { path: "knowledge/ongoing/v1", status: "Released", released: "2026-03-04", issues: { open: 0 }, blockers: { open: 0 } },
    { path: "knowledge/ongoing/v2", status: v2, released: v2 === "Released" ? "2026-06-21" : null, issues: { open: 2 }, blockers: { no: "unreadable" } },
  ],
  stories: [{ path: "knowledge/ongoing/v2/stories/001-lantern", stages: ["Completed", "In Progress", "Skipped", "Not Started", "Not Started", { no: "invalid" }], slices: [true, false] }],
});

/** What Studio's page holds after the channel's messages. */
const observed: ObservationView = viewOf(reduce(initialObservation(), { type: "state", seq: 1, status: { kind: "current" }, areas: { knowledge: { presence: "present", node: tree("t1") } } }).model, "connected");
const held = reduceRecords(initialRecords(), message("In Development"));

/** An equal snapshot as a consumer would write it: built here, from nothing of the page. */
const consumer = (v2: "In Development" | "Released" = "In Development"): Snapshot =>
  JSON.parse(JSON.stringify({ snapshot: 1, methodology: { declared: null, bundled: null, development: false }, knowledge: { presence: "present", node: tree() }, records: message(v2) })) as Snapshot;

const viewport = { width: 1280, height: 800 };
const nothing = (): void => undefined;
const time = { now: new Date(2026, 6, 15, 12) };
const render = (view: ObservationView, snapshot: Snapshot | undefined): string =>
  renderToStaticMarkup(<World snapshot={snapshot} observation={{ status: view.status, possiblyOutOfDate: view.possiblyOutOfDate, showTree: view.showTree }} handlers={{ openDocument: nothing, action: nothing }} time={time} size={viewport} />);

describe("the page draws from a snapshot (FR-011, AC-009)", () => {
  const snapshot = pageSnapshot(observed, held);

  it("builds the snapshot of the observed area and the held records, and it keeps the contract's rules", () => {
    expect(snapshot).toEqual(consumer());
    expect(validateSnapshot(snapshot)).toEqual([]);
    expect(snapshot?.records).toBe(held);
  });

  it("gives the same static markup of the world as a consumer's equal snapshot", () => {
    const studio = render(observed, snapshot);
    expect(studio).toContain("v2");
    expect(render(observed, consumer())).toBe(studio);
  });

  it("draws the records of the snapshot it is given, not ones it held before", () => {
    expect(render(observed, consumer("Released"))).not.toBe(render(observed, snapshot));
  });

  it("draws the tree of the snapshot it is given", () => {
    const other: Snapshot = { ...consumer(), knowledge: { presence: "present", node: { name: "knowledge", type: "directory", children: [{ name: "ongoing", type: "directory", children: [{ name: "v7", type: "directory", children: [{ name: "v7.md", type: "file" }] }] }] } } };
    const markup = render(observed, other);
    expect(markup).toContain("v7");
    expect(markup).not.toBe(render(observed, snapshot));
  });

  it("builds none before the observation has given a `knowledge` area", () => {
    const empty = viewOf(initialObservation(), "connecting");
    expect(pageSnapshot(empty, held)).toBeUndefined();
  });

  it("is pending, with development unknown, until a records message has arrived", () => {
    expect(pageSnapshot(observed, initialRecords())).toMatchObject({ methodology: { development: null }, records: { status: "pending" } });
  });
});

describe("the facts and the snapshot's records are one decision", () => {
  const read = message("In Development");
  const version = read.versions[0];
  const messages: unknown[] = [
    read,
    message("Released"),
    { type: "records", status: "unsupported" },
    { type: "records", status: "failed" },
    { ...read, development: "yes" },
    { ...read, versions: [{ ...version, status: "Shipped" }] },
    { ...read, versions: [{ ...version, released: "04-03-2026" }] },
    { ...read, versions: [{ ...version, issues: { open: 1, extra: true } }] },
    { ...read, stories: [{ path: "s", stages: ["Completed"], slices: [] }] },
    { ...read, stories: [{ path: "s", stages: Array(6).fill("Skipped"), slices: [] }] },
    { type: "records", status: "half" },
  ];

  it.each(messages.map((value) => [JSON.stringify(value), value] as const))("%s", (_text, value) => {
    const records = value as { status?: unknown; development?: unknown };
    const valid = validateSnapshot({ snapshot: 1, methodology: { declared: null, bundled: null, development: records.status === "read" && typeof records.development === "boolean" ? records.development : null }, knowledge: { presence: "absent" }, records: value }).length === 0;
    const before = reduceRecords(initialRecords(), { type: "records", status: "failed" });
    expect(reduceRecords(before, value) === value).toBe(valid);
    expect(reduceFacts(factsOf(before), value)).toEqual(valid ? factsOf(value as typeof before) : { kind: "failed" });
  });

  it("`pending` is the page's own word: a message that claims it is not adopted", () => {
    const before = reduceRecords(initialRecords(), read);
    expect(reduceRecords(before, { type: "records", status: "pending" })).toBe(before);
  });

  it("the same records give the same facts value, so nothing memoized on them is rebuilt", () => {
    expect(factsOf(held)).toBe(factsOf(held));
  });
});
