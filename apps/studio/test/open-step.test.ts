import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createSystemOpener } from "../src/server/opener.js";
import { runStudio } from "../src/server/run.js";
import type { Opener, StudioEvent, StudioResult } from "../src/server/types.js";
import { BUILT_PAGE, cleanupRoots, makeProject, settingsRoot, sleep } from "./clients.js";

// Story v2/002, slice 4: the browser-opening step of the startup (B4, FR-013, FR-014, FR-015; AC-018, AC-020).

afterEach(() => cleanupRoots());

interface Run {
  controller: AbortController;
  events: StudioEvent[];
  forced: Array<() => void>;
  result: Promise<StudioResult>;
  ready: Promise<string>;
}

function start(options: { open: boolean; opener?: Opener }): Run {
  const controller = new AbortController();
  const events: StudioEvent[] = [];
  const forced: Array<() => void> = [];
  let announce: (address: string) => void = () => undefined;
  const ready = new Promise<string>((resolve) => (announce = resolve));
  const result = runStudio({
    root: makeProject(),
    port: undefined,
    open: options.open,
    signal: controller.signal,
    report: (event) => {
      events.push(event);
      if (event.kind === "ready") announce(event.address);
    },
    onForcedEnding: (listener) => {
      forced.push(listener);
      return () => void forced.splice(forced.indexOf(listener), 1);
    },
    ...(options.opener === undefined ? {} : { opener: options.opener }),
    hooks: { assetsDirectory: BUILT_PAGE, settingsFolder: settingsRoot() },
  });
  return { controller, events, forced, result, ready };
}

const accepts = (port: number): Promise<boolean> =>
  new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });

describe("the opening of the browser", () => {
  it("is asked once, after the server accepts connections, with the launch address that carries the credential, and never waited for (AC-018)", async () => {
    const calls: Array<{ address: string; accepting: boolean }> = [];
    const opener: Opener = async (address) => {
      calls.push({ address, accepting: await accepts(Number(new URL(address).port)) });
      return new Promise(() => undefined);
    };
    const run = start({ open: true, opener });
    const address = await run.ready;
    await sleep(100);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.accepting).toBe(true);
    expect(calls[0]?.address).toMatch(new RegExp(`^${address.replace(/[./]/g, "\\$&")}launch\\?key=[A-Za-z0-9_-]{43}$`));
    // The opener never returns, and the instance still serves and stops.
    expect(await accepts(Number(new URL(address).port))).toBe(true);
    run.controller.abort("SIGTERM");
    expect(await run.result).toEqual({ status: "stopped" });
    expect(run.events.filter((event) => event.kind !== "ready")).toEqual([]);
    expect(run.events[0]).toMatchObject({ kind: "ready", launchAddress: undefined });
  });

  it("is never asked with --no-open, and the ready report then carries the launch address instead", async () => {
    let called = 0;
    const run = start({ open: false, opener: () => (called++, Promise.resolve({ ok: true })) });
    await run.ready;
    await sleep(50);
    expect(called).toBe(0);
    expect(run.events).toHaveLength(1);
    expect(run.events[0]).toMatchObject({ kind: "ready", launchAddress: expect.stringMatching(/\/launch\?key=[A-Za-z0-9_-]{43}$/) as string });
    run.controller.abort("SIGINT");
    await run.result;
  });

  it("reports that the browser was opened, or why it could not be, with the launch address, and keeps serving (AC-020)", async () => {
    const opened = start({ open: true, opener: () => Promise.resolve({ ok: true }) });
    await opened.ready;
    await sleep(50);
    expect(opened.events.map((event) => event.kind)).toEqual(["ready", "opened"]);
    opened.controller.abort("SIGINT");
    await opened.result;

    for (const opener of [() => Promise.resolve({ ok: false as const, reason: "no display" }), () => Promise.reject(new Error("boom"))]) {
      const failed = start({ open: true, opener });
      const address = await failed.ready;
      await sleep(50);
      expect(failed.events[1]).toMatchObject({ kind: "open-failed", launchAddress: expect.stringMatching(/\/launch\?key=/) as string });
      expect(await accepts(Number(new URL(address).port))).toBe(true);
      failed.controller.abort("SIGINT");
      expect(await failed.result).toEqual({ status: "stopped" });
    }
  });

  it("says nothing after the instance began to end", async () => {
    let finish: (value: { ok: true }) => void = () => undefined;
    const run = start({ open: true, opener: () => new Promise((resolve) => (finish = resolve)) });
    await run.ready;
    run.controller.abort("SIGTERM");
    await run.result;
    finish({ ok: true });
    await sleep(50);
    expect(run.events.map((event) => event.kind)).toEqual(["ready"]);
  });

  it("ends the opener's process with the instance, and at once on a forced ending", async () => {
    for (const forced of [false, true]) {
      const directory = mkdtempSync(path.join(os.tmpdir(), "rdd-studio-open-step-"));
      const file = path.join(directory, "open");
      const record = path.join(directory, "pid");
      writeFileSync(file, `#!/bin/sh\necho $$ > '${record}'\nexec sleep 60\n`);
      chmodSync(file, 0o755);
      const run = start({ open: true, opener: createSystemOpener({ executable: file, timeoutMs: 60_000, environment: { DISPLAY: ":0" } }) });
      await run.ready;
      for (let i = 0; i < 500 && !existsSync(record); i++) await sleep(10);
      const pid = Number(readFileSync(record, "utf8").trim());
      const alive = (): boolean => {
        try {
          process.kill(pid, 0);
          return true;
        } catch {
          return false;
        }
      };
      expect(alive()).toBe(true);
      if (forced) run.forced[0]?.();
      else run.controller.abort("SIGTERM");
      for (let i = 0; i < 100 && alive(); i++) await sleep(20);
      expect(alive(), forced ? "forced" : "graceful").toBe(false);
      if (forced) run.controller.abort("SIGTERM");
      await run.result;
      rmSync(directory, { recursive: true, force: true });
    }
  });
});
