import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AttachmentStore } from "../src/server/attachments/store.js";
import type { Reservation } from "../src/server/attachments/store.js";
import { AttachmentTree } from "../src/server/attachments/tree.js";
import type { Step } from "../src/server/attachments/tree.js";
import type { AttachmentTuning } from "../src/server/attachments/limits.js";
import { FakeSession, cleanup, listing, makeTemp, png, sessionId } from "./attachments-helpers.js";

// Story v2.1/011, slice 2 (FR-005, FR-016 to FR-018, AC-005, AC-016 to AC-018, AC-023, decision C-2): the accounting and the confirmed-end rule.
const created: string[] = [];
afterEach(() => cleanup(created));

const uid = process.getuid?.() ?? 0;
const rootOf = (temp: string): string => path.join(temp, `rdd-studio-attachments-${String(uid)}`);

function bench(tuning?: AttachmentTuning, fail?: (step: Step) => boolean) {
  const temp = makeTemp(created);
  const tree = AttachmentTree.open({ directory: temp, ...(fail === undefined ? {} : { fail }) });
  return { temp, store: new AttachmentStore(tree, tuning) };
}

const reserved = (outcome: ReturnType<AttachmentStore["reserve"]>): Reservation => {
  if (!outcome.ok) throw new Error(`refused: ${outcome.reason}`);
  return outcome.reservation;
};

async function keepOne(store: AttachmentStore, session: FakeSession, bytes = png()): Promise<string> {
  const file = await store.keep(reserved(store.reserve(session, bytes.length)), bytes, "png");
  if (file === undefined) throw new Error("not kept");
  return file;
}

describe("the limits, at, one below and one above each (FR-005, AC-005)", () => {
  it("refuses an image over the size limit and accepts one exactly at it", () => {
    const { store } = bench({ imageBytes: 100 });
    const session = new FakeSession(sessionId(1));
    expect(store.reserve(session, 101)).toEqual({ ok: false, reason: "too-large" });
    expect(store.reserve(session, 100).ok).toBe(true);
  });

  it("refuses the image after the count limit of a terminal, and reports which limit", async () => {
    const { store } = bench({ imagesPerTerminal: 2 });
    const session = new FakeSession(sessionId(1));
    await keepOne(store, session);
    expect((await keepOne(store, session)).length).toBeGreaterThan(0);
    expect(store.reserve(session, 10)).toEqual({ ok: false, reason: "limit", which: "images" });
    expect(store.reserve(new FakeSession(sessionId(2)), 10).ok, "another terminal is not limited").toBe(true);
  });

  it("refuses at the bytes of a terminal and at the bytes of an instance, counting what is only reserved", () => {
    const { store } = bench({ bytesPerTerminal: 100, bytesPerInstance: 150 });
    const one = new FakeSession(sessionId(1));
    const two = new FakeSession(sessionId(2));
    reserved(store.reserve(one, 60));
    expect(store.reserve(one, 41)).toEqual({ ok: false, reason: "limit", which: "terminal" });
    reserved(store.reserve(one, 40));
    reserved(store.reserve(two, 50));
    expect(store.reserve(two, 1)).toEqual({ ok: false, reason: "limit", which: "instance" });
    expect(store.accounts().instanceBytes).toBe(150);
  });

  it("allows at most the in-flight number of transfers at once, whatever their sizes, and frees a place on release", () => {
    const { store } = bench({ inFlightPerInstance: 2 });
    const a = reserved(store.reserve(new FakeSession(sessionId(1)), 1));
    reserved(store.reserve(new FakeSession(sessionId(2)), 1));
    expect(store.reserve(new FakeSession(sessionId(3)), 1)).toEqual({ ok: false, reason: "busy" });
    store.release(a);
    store.release(a);
    expect(store.accounts().inFlight).toBe(1);
    expect(store.reserve(new FakeSession(sessionId(3)), 1).ok).toBe(true);
  });

  it("admits at most four transfers of 10 MiB at once with the shipped limits, which is the 40 MiB the transfers can hold in memory (VC-16, R-9)", () => {
    const { store } = bench();
    const MIB = 1024 * 1024;
    const taken = Array.from({ length: 6 }, (_, index) => store.reserve(new FakeSession(sessionId(index + 1)), 10 * MIB));
    expect(taken.filter((outcome) => outcome.ok)).toHaveLength(4);
    expect(taken.filter((outcome) => !outcome.ok).map((outcome) => (outcome.ok ? "" : outcome.reason))).toEqual(["busy", "busy"]);
    expect(store.accounts()).toMatchObject({ instanceBytes: 40 * MIB, inFlight: 4 });
  });

  it("lets racing reservations take only what fits: of ten at once on a limit of three, exactly three win", () => {
    const { store } = bench({ imagesPerTerminal: 3 });
    const session = new FakeSession(sessionId(1));
    const outcomes = Array.from({ length: 10 }, () => store.reserve(session, 1));
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(3);
    expect(store.accounts().sessions[sessionId(1)]).toEqual({ images: 3, bytes: 3 });
  });

  it("gives back every reservation that fails and leaves the accounting at zero", () => {
    const { store } = bench();
    const session = new FakeSession(sessionId(1));
    for (const size of [5, 6, 7]) store.release(reserved(store.reserve(session, size)));
    expect(store.accounts()).toMatchObject({ instanceBytes: 0, inFlight: 0, sessions: { [sessionId(1)]: { images: 0, bytes: 0 } } });
  });

  it("refuses for a session that has ended and, with no usable tree, for storage", () => {
    const { store } = bench();
    const ended = new FakeSession(sessionId(1));
    ended.confirmEnd();
    expect(store.reserve(ended, 1)).toEqual({ ok: false, reason: "ended" });
    const none = new AttachmentStore(undefined);
    expect(none.available).toBe(false);
    expect(none.reserve(new FakeSession(sessionId(2)), 1)).toEqual({ ok: false, reason: "storage" });
  });
});

describe("storing, and failing to store (AC-004, AC-023)", () => {
  it("stores the bytes, settles the accounting, and returns a path inside the instance's tree", async () => {
    const { temp, store } = bench();
    const session = new FakeSession(sessionId(1));
    const file = await keepOne(store, session, png(500));
    expect(file.startsWith(rootOf(temp))).toBe(true);
    expect(store.accounts()).toMatchObject({ instanceBytes: 500, inFlight: 0, sessions: { [sessionId(1)]: { images: 1, bytes: 500 } } });
  });

  it("leaves no file and no accounting when the write fails, and says nothing else", async () => {
    let failing = false;
    const { temp, store } = bench(undefined, (step) => failing && step === "write");
    const session = new FakeSession(sessionId(1));
    failing = true;
    expect(await store.keep(reserved(store.reserve(session, 64)), png(64), "png")).toBeUndefined();
    expect(store.accounts()).toMatchObject({ instanceBytes: 0, inFlight: 0 });
    const tree = readdirSync(rootOf(temp), { recursive: true }).filter((name) => String(name).endsWith(".png"));
    expect(tree).toEqual([]);
  });

  it("removes a stored image that could not be delivered at once, and gives its room back", async () => {
    const { store } = bench();
    const session = new FakeSession(sessionId(1));
    const file = await keepOne(store, session, png(200));
    store.discard(session, file, 200);
    expect(existsSync(file)).toBe(false);
    expect(store.accounts().sessions[sessionId(1)]).toEqual({ images: 0, bytes: 0 });
  });
});

describe("when stored images are removed (FR-016 to FR-018, AC-016 to AC-018, decision C-2)", () => {
  it("keeps an image while the process runs, however long and whatever else is stored", async () => {
    const { store } = bench();
    const session = new FakeSession(sessionId(1));
    const file = await keepOne(store, session);
    await keepOne(store, session);
    expect(existsSync(file)).toBe(true);
  });

  it("removes a session's folder when its process end is confirmed, and only that session's", async () => {
    const { store } = bench();
    const one = new FakeSession(sessionId(1));
    const two = new FakeSession(sessionId(2));
    const a = await keepOne(store, one);
    const b = await keepOne(store, two);
    one.confirmEnd();
    expect(existsSync(a)).toBe(false);
    expect(existsSync(path.dirname(a))).toBe(false);
    expect(existsSync(b)).toBe(true);
    expect(store.accounts().instanceBytes).toBe(png().length);
  });

  it("at a graceful stop removes the folders of confirmed ends and the instance's own folder when nothing is left", async () => {
    const { temp, store } = bench();
    const one = new FakeSession(sessionId(1));
    await keepOne(store, one);
    one.confirmEnd();
    await store.dispose();
    expect(listing(temp)).toEqual([]);
  });

  it("at a graceful or a forced stop LEAVES the images of a session whose end is not confirmed, even one marked ended by the forced ending, for the next start", async () => {
    for (const how of ["dispose", "disposeSync"] as const) {
      const { temp, store } = bench();
      const running = new FakeSession(sessionId(1));
      const forced = new FakeSession(sessionId(2));
      const confirmed = new FakeSession(sessionId(3));
      const a = await keepOne(store, running);
      const b = await keepOne(store, forced);
      const c = await keepOne(store, confirmed);
      forced.markEnded();
      confirmed.state = "ended";
      confirmed.exit = { signal: "SIGKILL" };
      if (how === "dispose") await store.dispose();
      else store.disposeSync();
      expect(existsSync(a), `${how}: running`).toBe(true);
      expect(existsSync(b), `${how}: marked ended without an exit`).toBe(true);
      expect(existsSync(c), `${how}: exit confirmed`).toBe(false);
      expect(readdirSync(rootOf(temp)), `${how}: the instance folder stays`).toHaveLength(1);
    }
  });

  it("is recovered by the next start's sweep once the instance is provably dead, and not before", async () => {
    const { temp, store } = bench();
    const session = new FakeSession(sessionId(1));
    const file = await keepOne(store, session);
    const next = AttachmentTree.open({ directory: temp }) as AttachmentTree;
    expect(next.sweepAbandoned(), "the first instance is alive").toBe(0);
    expect(existsSync(file)).toBe(true);
    store.disposeSync();
    expect(next.sweepAbandoned()).toBe(1);
    expect(existsSync(file)).toBe(false);
    next.close();
  });

  it("refuses new images once it is stopping, retries nothing it cannot and throws nothing at a session", async () => {
    const { store } = bench(undefined, (step) => step === "remove");
    const session = new FakeSession(sessionId(1));
    await keepOne(store, session).catch(() => undefined);
    expect(() => {
      session.confirmEnd();
      store.disposeSync();
      store.disposeSync();
    }).not.toThrow();
    expect(store.reserve(session, 1).ok).toBe(false);
    expect(await store.sweepAbandoned()).toBeGreaterThanOrEqual(0);
  });
});
