import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, initializedProject, launchAddressOf, scratch, startStudio, treeSnapshot } from "./studio-helpers.js";
import { claimWire, launchWire, openWire, pageHeaders } from "./terminal-wire.js";

// Story v2/011, slice 9 (VC-22; FR-025, AC-024, AC-033): Knowledge Search against the built `rdd studio` over the raw channel. No browser, no real agent.

vi.setConfig({ testTimeout: 120_000 });
afterEach(cleanup);

async function start() {
  const root = await initializedProject();
  const write = (relative: string, text: string): void => {
    const target = path.join(root, ...relative.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, text);
  };
  write("knowledge/ongoing/v1/stories/export-reports/02-plan.md", "# Plan\n\nThe export runs nightly.\n");
  write("knowledge/.env", "export\n");
  write("outside.md", "export\n");
  symlinkSync(path.join(root, "outside.md"), path.join(root, "knowledge", "linked.md"));
  const home = scratch("rdd-search-home-");
  const instance = startStudio(root, ["--no-open"], { home, command: "studio-seams" });
  const port = await instance.port();
  const launch = await launchWire(await launchAddressOf(instance));
  const { wire } = await claimWire(port, launch);
  let seq = 0;
  return {
    root,
    port,
    cookie: launch.cookie,
    async ask(query: string, contents: boolean) {
      wire.send({ type: "search", seq: ++seq, query, contents });
      const mine = seq;
      await wire.until(() => wire.of("search-result").some((message) => message["seq"] === mine), "the answer", 30_000);
      return wire.of("search-result").find((message) => message["seq"] === mine) as { results: Array<{ path: string; kind: string }>; total: number; partial?: string };
    },
    async end() {
      instance.child.kill("SIGINT");
      await instance.done;
    },
  };
}

describe("Knowledge Search over the channel", () => {
  it("finds names and, when asked, words, never a protected name or a link, and writes nothing", async () => {
    const s = await start();
    const before = treeSnapshot(path.join(s.root, "knowledge"));
    // the observation's first scan is not waited for by the channel: ask until it has seen the Story
    await vi.waitFor(async () => expect((await s.ask("export-reports", false)).total).toBe(1), { timeout: 30_000, interval: 300 });
    const names = await s.ask("export", false);
    expect(names.results.map((result) => `${result.kind} ${result.path}`)).toEqual(["folder knowledge/ongoing/v1/stories/export-reports"]);
    const words = await s.ask("export", true);
    expect(words.results.map((result) => `${result.kind} ${result.path}`)).toEqual(["folder knowledge/ongoing/v1/stories/export-reports", "text knowledge/ongoing/v1/stories/export-reports/02-plan.md"]);
    expect(treeSnapshot(path.join(s.root, "knowledge"))).toEqual(before);
    await s.end();
  });

  it("refuses a search from a connection that has not proved the terminal capability", async () => {
    const s = await start();
    const stranger = await openWire(s.port, pageHeaders(s.port, s.cookie));
    stranger.send({ type: "search", seq: 1, query: "export", contents: true });
    await stranger.closed;
    expect(stranger.of("search-result")).toEqual([]);
    await s.end();
  });
});
