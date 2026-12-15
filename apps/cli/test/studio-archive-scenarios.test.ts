import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PageClient } from "./document-wire.js";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio, treeSnapshot } from "./studio-helpers.js";
import { claimWire, launchWire } from "./terminal-wire.js";

// Story v2/011, slice 6 (VC-12; FR-019, AC-018, AC-029, EC-6): an open document at its version's release, against the built `rdd studio` over the raw channel, with the page's own
// session state machine. A tripwire `git` stands first on PATH and the project has a `.git` directory. No browser, no real agent.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

const DOC = "knowledge/ongoing/v6/stories/001-x/01-spec.md";
const hub = (status: string): string => ["# Version", "", `- **Status:** ${status}`, "- **Base Version:** —", "- **Created:** 2026-12-01", "- **Released:** —", "", "## Stories", "", "| Story | Status |", "|---|---|", ""].join("\n");

async function start(hold?: { point: string; dir: string }) {
  const root = await initializedProject();
  const manifest = path.join(root, ".rdd", "manifest.json");
  writeFileSync(manifest, `${JSON.stringify({ ...(JSON.parse(readFileSync(manifest, "utf8")) as object), methodologyVersion: "2.2.0" }, null, 2)}\n`);
  const write = (relative: string, text: string): void => {
    const target = path.join(root, ...relative.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  };
  write("knowledge/ongoing/v6/v6.md", hub("In Development"));
  write(DOC, "# spec\n");
  write(".git/HEAD", "ref: refs/heads/main\n");
  const work = scratch("rdd-archive-work-");
  const tripwire = path.join(work, "git.log");
  writeFileSync(path.join(work, "git"), `#!/bin/sh\necho git >> '${tripwire}'\nexit 97\n`);
  chmodSync(path.join(work, "git"), 0o755);
  const home = scratch("rdd-archive-home-");
  const env = { PATH: `${work}${path.delimiter}${process.env["PATH"] ?? ""}`, RDD_FIXTURE_DOCUMENTS: JSON.stringify({ tuning: { saveBurst: 1000, savePerSecond: 1000 }, ...(hold === undefined ? {} : { archiveHold: hold }) }) };
  const instance = startStudio(root, ["--no-open"], { home, command: "studio-seams", env });
  const port = await instance.port();
  const launch = await launchWire(await launchAddressOf(instance));
  const { wire } = await claimWire(port, launch);
  const client = new PageClient(wire);
  const git = treeSnapshot(path.join(root, ".git"));
  return {
    root,
    client,
    read: () => readFileSync(path.join(root, ...DOC.split("/")), "utf8"),
    release: () => write("knowledge/ongoing/v6/v6.md", hub("Released")),
    async end() {
      instance.child.kill("SIGINT");
      await instance.done;
      expect(existsSync(tripwire), "no process named git was run").toBe(false);
      expect(treeSnapshot(path.join(root, ".git")), "the .git directory is untouched").toEqual(git);
    },
  };
}

const kindOf = (session: { view(): { status: { kind: string } } }): string => session.view().status.kind;

describe("an open document at its version's release (plan 2.7 B)", () => {
  it("keeps text that could not be saved, held as unsaved, and never writes it, even with the folder writable again", async () => {
    const s = await start();
    const session = await s.client.session(DOC);
    const folder = path.join(s.root, ...path.dirname(DOC).split("/"));
    chmodSync(folder, 0o555);
    try {
      session.edit("# spec\ntyped\n");
      await s.client.until(() => kindOf(session) === "cannot-save", "the refused save");
      s.release();
      session.released();
      expect(session.view().status).toEqual({ kind: "released", held: "unsaved" });
    } finally {
      chmodSync(folder, 0o755);
    }
    session.saveNow();
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    expect(s.read()).toBe("# spec\n");
    expect(session.view().text).toBe("# spec\ntyped\n");
    await s.end();
  });

  it("is refused by Studio, and held as unsaved, when the release is on disk before the page reads it", async () => {
    const s = await start();
    const session = await s.client.session(DOC);
    s.release();
    session.edit("# spec\ntyped\n");
    await s.client.until(() => kindOf(session) === "released", "the refusal");
    expect(session.view().status).toEqual({ kind: "released", held: "unsaved" });
    expect(s.read()).toBe("# spec\n");
    await s.end();
  });

  it.each([
    ["all of it saved: nothing is held, and the view is read again", "", false],
    ["more typed meanwhile: partly unsaved", "more\n", true],
  ] as const)("waits for the save that was already past the check when the release landed: %s", async (_, later, held) => {
    const dir = scratch("rdd-archive-hold-");
    const s = await start({ point: "after-archive-check", dir });
    const session = await s.client.session(DOC);
    writeFileSync(path.join(dir, "arm-after-archive-check"), "");
    session.edit("# spec\ntyped\n");
    await s.client.until(() => existsSync(path.join(dir, "held-after-archive-check")), "the save at its hold point");
    s.release();
    session.released();
    expect(session.view().status).toEqual({ kind: "released", held: "waiting" });
    if (later !== "") session.edit(`# spec\ntyped\n${later}`);
    writeFileSync(path.join(dir, "release-after-archive-check"), "");
    await s.client.until(() => !session.inFlight, "the answer");
    expect(s.read()).toBe("# spec\ntyped\n");
    if (held) expect(session.view().status).toEqual({ kind: "released", held: "partly" });
    else expect(session.view()).toMatchObject({ held: false, reopen: "saved" });
    const again = await s.client.session(DOC);
    expect(again.view()).toMatchObject({ editable: false, readOnly: "released-version", text: "# spec\ntyped\n" });
    await s.end();
  });
});
