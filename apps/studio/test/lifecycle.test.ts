import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { OwnedResources } from "../src/server/registry.js";
import { runStudio } from "../src/server/run.js";
import type { StudioEvent, StudioHooks, StudioPausePoint, StudioRequest, StudioResult } from "../src/server/types.js";
import { BUILT_PAGE, cleanupRoots, settingsRoot } from "./clients.js";
import { LOCK_FILE } from "./holder.js";

// Story v2/002, slice 2: the owned-resources registry, the startup transaction and its endings (FR-026 to FR-030; AC-034 to AC-038).

const created: string[] = [];
afterEach(() => {
  for (const directory of created.splice(0)) rmSync(directory, { recursive: true, force: true });
  cleanupRoots();
});

function makeProject(): string {
  const root = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-studio-life-")));
  created.push(root);
  mkdirSync(path.join(root, ".rdd"));
  return root;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const lockOf = (root: string): string => path.join(root, LOCK_FILE);

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen({ host: "127.0.0.1", port: 0 }, () => {
      const address = server.address();
      const port = typeof address === "object" && address !== null ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}

function accepts(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.connect({ host: "127.0.0.1", port });
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

interface Started {
  controller: AbortController;
  result: Promise<StudioResult>;
  events: StudioEvent[];
  forced: Array<() => void>;
  ready: Promise<string>;
}

function start(root: string, options: { port?: number; hooks?: StudioHooks } = {}): Started {
  const controller = new AbortController();
  const events: StudioEvent[] = [];
  const forced: Array<() => void> = [];
  let announce: (address: string) => void = () => undefined;
  const ready = new Promise<string>((resolve) => (announce = resolve));
  const request: StudioRequest = {
    root,
    port: options.port,
    open: false,
    signal: controller.signal,
    report: (event) => {
      events.push(event);
      if (event.kind === "ready") announce(event.address);
    },
    onForcedEnding: (listener) => {
      forced.push(listener);
      return () => void forced.splice(forced.indexOf(listener), 1);
    },
    hooks: { assetsDirectory: BUILT_PAGE, settingsFolder: settingsRoot(), ...options.hooks },
  };
  return { controller, result: runStudio(request), events, forced, ready };
}

describe("the owned-resources registry (FR-030)", () => {
  it("disposes in reverse registration order, each once, and again does nothing", async () => {
    const order: string[] = [];
    const resources = new OwnedResources();
    for (const name of ["a", "b", "c"]) resources.own(name, () => void order.push(name));
    await resources.disposeAll(1000);
    await resources.disposeAll(1000);
    expect(order).toEqual(["c", "b", "a"]);
    expect(resources.problems).toEqual([]);
  });

  it("waits for an asynchronous disposer before the next one", async () => {
    const order: string[] = [];
    const resources = new OwnedResources();
    resources.own("first", () => void order.push("first"));
    resources.own("slow", async () => {
      await sleep(40);
      order.push("slow");
    });
    await resources.disposeAll(1000);
    expect(order).toEqual(["slow", "first"]);
  });

  it("records a disposer that throws or runs past the deadline, and still runs the others", async () => {
    const order: string[] = [];
    const resources = new OwnedResources();
    resources.own("last-to-run", () => void order.push("last-to-run"));
    resources.own("hangs", () => new Promise<void>(() => undefined));
    resources.own("throws", () => {
      throw new Error("boom");
    });
    const started = Date.now();
    await resources.disposeAll(150);
    expect(Date.now() - started).toBeLessThan(1000);
    expect(order).toEqual(["last-to-run"]);
    expect(resources.problems).toEqual(["throws:failed", "hangs:late"]);
  });

  it("disposes a resource registered while disposing, and knows what is still registered", async () => {
    const order: string[] = [];
    const resources = new OwnedResources();
    resources.own("outer", () => {
      order.push("outer");
    });
    resources.own("registers", () => {
      order.push("registers");
      resources.own("late", () => void order.push("late"));
    });
    expect(resources.has("outer")).toBe(true);
    await resources.disposeAll(1000);
    expect(order).toEqual(["registers", "late", "outer"]);
    expect(resources.has("outer")).toBe(false);
  });
});

describe("serving and the graceful shutdown (AC-004, AC-034, AC-037, AC-038)", () => {
  it("reports the address it is bound to, serves, stops on the signal, and leaves nothing (AC-034, AC-037)", async () => {
    const root = makeProject();
    const before = process.getActiveResourcesInfo().filter((name) => name === "TCPServerWrap").length;
    const run = start(root);
    const address = await run.ready;
    const port = Number(new URL(address).port);
    expect(address).toBe(`http://127.0.0.1:${port}/`);
    expect(run.events).toEqual([{ kind: "ready", address, launchAddress: expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43}$/) as string }]);
    expect(await accepts(port)).toBe(true);
    expect(existsSync(lockOf(root))).toBe(true);
    run.controller.abort("SIGTERM");
    expect(await run.result).toEqual({ status: "stopped" });
    expect(await accepts(port)).toBe(false);
    expect(existsSync(lockOf(root))).toBe(false);
    expect(run.forced).toEqual([]);
    // The listener's handle is released by the loop a moment after `close` reports, so give it that moment.
    for (let i = 0; i < 50 && process.getActiveResourcesInfo().filter((name) => name === "TCPServerWrap").length > before; i++) await sleep(10);
    expect(process.getActiveResourcesInfo().filter((name) => name === "TCPServerWrap").length).toBe(before);
  });

  it("answers every request with the fixed refusal and nothing else at this step", async () => {
    const root = makeProject();
    const run = start(root);
    const port = Number(new URL(await run.ready).port);
    const answer = await new Promise<string>((resolve) => {
      const socket = net.connect({ host: "127.0.0.1", port });
      let text = "";
      socket.setEncoding("utf8");
      socket.on("data", (chunk: string) => (text += chunk));
      socket.on("close", () => resolve(text));
      socket.on("connect", () => socket.write(`GET /.rdd/manifest.json HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nConnection: close\r\n\r\n`));
    });
    expect(answer).toMatch(/^HTTP\/1\.1 403 Forbidden\r\n/);
    expect(answer).toContain("This request was refused. Open the address printed by \"rdd studio\" in the project.");
    expect(answer).not.toMatch(/access-control/i);
    run.controller.abort("SIGINT");
    await run.result;
  });

  it("closes idle keep-alive connections and ends a client that never finishes its request after the grace period, within 5 seconds (AC-034)", async () => {
    const root = makeProject();
    const run = start(root);
    const port = Number(new URL(await run.ready).port);
    const idle = net.connect({ host: "127.0.0.1", port });
    await new Promise<void>((resolve) => idle.once("connect", () => resolve()));
    idle.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`);
    const stuck = net.connect({ host: "127.0.0.1", port });
    await new Promise<void>((resolve) => stuck.once("connect", () => resolve()));
    stuck.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nX-Slow: `);
    for (const socket of [idle, stuck]) {
      socket.on("error", () => undefined);
      socket.resume();
    }
    await sleep(100);
    const closed = Promise.all([idle, stuck].map((socket) => new Promise<void>((resolve) => (socket.destroyed ? resolve() : socket.once("close", () => resolve())))));
    const started = Date.now();
    run.controller.abort("SIGHUP");
    expect(await run.result).toEqual({ status: "stopped" });
    await closed;
    expect(Date.now() - started).toBeLessThan(5000);
  });

  it("ends a resource registered with the instance's cleanup point on a graceful ending, before the claim is released (AC-038)", async () => {
    const root = makeProject();
    const order: string[] = [];
    const run = start(root, {
      hooks: {
        serving: (instance) => instance.own("test-resource", () => void order.push(`resource:${existsSync(lockOf(root)) ? "claimed" : "released"}`)),
      },
    });
    await run.ready;
    run.controller.abort("SIGTERM");
    await run.result;
    expect(order).toEqual(["resource:claimed"]);
  });

  it("stops without waiting when the signal arrived while the instance was becoming ready", async () => {
    const root = makeProject();
    const run = start(root, { hooks: { serving: () => undefined } });
    await run.ready;
    run.controller.abort("SIGINT");
    expect(await run.result).toEqual({ status: "stopped" });
  });
});

describe("a failure after start (AC-036, AC-037, AC-038)", () => {
  it("shuts down like a graceful ending and reports the failure's code", async () => {
    const root = makeProject();
    const disposed: string[] = [];
    let control: { fail(error: Error): void } | undefined;
    const run = start(root, {
      hooks: {
        serving: (instance) => {
          control = instance;
          instance.own("test-resource", () => void disposed.push("test-resource"));
        },
      },
    });
    const port = Number(new URL(await run.ready).port);
    control?.fail(Object.assign(new Error("server failure"), { code: "ECONNRESET" }));
    expect(await run.result).toEqual({ status: "failed", code: "ECONNRESET" });
    expect(disposed).toEqual(["test-resource"]);
    expect(await accepts(port)).toBe(false);
    expect(existsSync(lockOf(root))).toBe(false);
  });

  it("uses the error's name when it has no code", async () => {
    const root = makeProject();
    let control: { fail(error: Error): void } | undefined;
    const run = start(root, { hooks: { serving: (instance) => void (control = instance) } });
    await run.ready;
    control?.fail(new TypeError("no code"));
    expect(await run.result).toEqual({ status: "failed", code: "TypeError" });
  });
});

describe("the startup transaction rolls back in reverse order (AC-035, AC-009, AC-010)", () => {
  const POINTS: StudioPausePoint[] = ["before-claim", "claimed", "bound", "ready-before-open"];

  it.each(POINTS)("a signal at the %s step leaves no listener and no state, and starts nothing further", async (point) => {
    const root = makeProject();
    const port = await freePort();
    const steps: StudioPausePoint[] = [];
    const controller = new AbortController();
    const events: StudioEvent[] = [];
    const result = await runStudio({
      root,
      port,
      open: false,
      signal: controller.signal,
      report: (event) => void events.push(event),
      onForcedEnding: () => () => undefined,
      hooks: {
        assetsDirectory: BUILT_PAGE,
        settingsFolder: settingsRoot(),
        pause: (step) => {
          steps.push(step);
          if (step === point) controller.abort("SIGHUP");
        },
      },
    });
    expect(result).toEqual({ status: "interrupted", signal: "SIGHUP" });
    expect(events).toEqual([]);
    expect(await accepts(port)).toBe(false);
    expect(existsSync(lockOf(root))).toBe(false);
    expect(steps).toEqual(POINTS.slice(0, POINTS.indexOf(point) + 1));
  });

  it("names the signal that interrupted, and takes an abort without a name as SIGINT", async () => {
    for (const [reason, expected] of [["SIGTERM", "SIGTERM"], [undefined, "SIGINT"], ["something else", "SIGINT"]] as const) {
      const root = makeProject();
      const controller = new AbortController();
      const result = await runStudio({ root, port: undefined, open: false, signal: controller.signal, report: () => undefined, onForcedEnding: () => () => undefined, hooks: { assetsDirectory: BUILT_PAGE, settingsFolder: settingsRoot(), pause: () => controller.abort(reason) } });
      expect(result).toEqual({ status: "interrupted", signal: expected });
    }
  });

  it("a port that is held fails the attempt, names the port, uses no other, disturbs the occupant and removes the claim (AC-009)", async () => {
    const root = makeProject();
    const occupant = net.createServer((socket) => {
      socket.on("error", () => undefined);
      socket.resume();
      socket.end("occupant\n");
    });
    await new Promise<void>((resolve) => occupant.listen({ host: "127.0.0.1", port: 0 }, () => resolve()));
    const address = occupant.address();
    const held = typeof address === "object" && address !== null ? address.port : 0;
    const run = start(root, { port: held });
    expect(await run.result).toEqual({ status: "port-unavailable", port: held, code: "EADDRINUSE" });
    expect(existsSync(lockOf(root))).toBe(false);
    expect(await accepts(held)).toBe(true);
    await new Promise<void>((resolve) => occupant.close(() => resolve()));
  });

  it("a conflict injected between the claim and the bind is a port failure, never a running instance (AC-010)", async () => {
    const root = makeProject();
    const port = await freePort();
    const occupant = net.createServer();
    const run = start(root, {
      port,
      hooks: {
        pause: async (step) => {
          if (step === "claimed") await new Promise<void>((resolve) => occupant.listen({ host: "127.0.0.1", port }, () => resolve()));
        },
      },
    });
    expect(await run.result).toEqual({ status: "port-unavailable", port, code: "EADDRINUSE" });
    expect(run.events).toEqual([]);
    await new Promise<void>((resolve) => occupant.close(() => resolve()));
    expect(existsSync(lockOf(root))).toBe(false);
  });

  it("a held project is reported with the holder and starts nothing, and a refused one reports why (FR-008, FR-012)", async () => {
    const root = makeProject();
    const first = start(root);
    const address = await first.ready;
    const second = await start(root).result;
    expect(second).toEqual({ status: "already-running", pid: process.pid, address });
    expect(await accepts(Number(new URL(address).port))).toBe(true);
    first.controller.abort("SIGINT");
    expect(await first.result).toEqual({ status: "stopped" });

    const missing = path.join(root, "absent");
    const refused = await start(missing).result;
    expect(refused).toMatchObject({ status: "exclusivity-unavailable", reason: '".rdd" cannot be used (ENOENT)' });
  });
});

describe("the forced ending (AC-035)", () => {
  it("releases the claim synchronously when the registered listener runs, so the project can be claimed at once", async () => {
    const root = makeProject();
    const run = start(root);
    await run.ready;
    expect(run.forced).toHaveLength(1);
    run.forced[0]?.();
    expect(existsSync(lockOf(root))).toBe(false);
    run.controller.abort("SIGTERM");
    await run.result;
  });

  it("removes its listener when the instance ends", async () => {
    const root = makeProject();
    const run = start(root);
    await run.ready;
    run.controller.abort("SIGTERM");
    await run.result;
    expect(run.forced).toEqual([]);
  });
});
