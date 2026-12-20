import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { alive, runUnderPty } from "./process-helpers.js";
import { loopbackBlock } from "./network-block.js";
import { accepts, cleanOutcome, cleanup, freePort, http, initializedProject, launchAddressOf, occupy, openChannel, openLaunch, rawExchange, scratch, startStudio, treeSnapshot, waitFor } from "./studio-helpers.js";

// Story v2/002, slice 2: `rdd studio` as a process (AC-004 to AC-017, AC-034 to AC-039, AC-042; EC-3, EC-7, EC-9, EC-12).
// The built `rdd` runs the shipped command; the fixture CLI adds only pause points and failure injection.

vi.setConfig({ testTimeout: 60_000 });
afterEach(cleanup);

const LOCK = path.join(".rdd", "studio.lock");
const NOT_INITIALIZED = 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n';

const home = (): string => scratch("rdd-studio-home-");
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function stop(instance: ReturnType<typeof startStudio>, signal: NodeJS.Signals = "SIGTERM"): Promise<Awaited<typeof instance.done>> {
  instance.child.kill(signal);
  return instance.done;
}

describe("a running instance (AC-004, AC-006, AC-007, AC-008)", () => {
  it("keeps running until signaled and names the canonical root, also through a symbolic link and with a relative --cwd (AC-004)", async () => {
    const project = await initializedProject();
    const parent = scratch();
    const link = path.join(parent, "link");
    symlinkSync(project, link);
    const through = startStudio(link, ["--no-open"], { home: home() });
    const address = await through.address();
    // With --no-open the output is exactly the report and, after the stop, the stop notice.
    expect(through.child.exitCode).toBeNull();
    const finished = await stop(through);
    expect(finished).toMatchObject({ code: 0, signal: null, stderr: "" });
    expect(finished.stdout).toMatch(new RegExp(`^Studio is running for the project at "${project}"\\.\nAddress: ${address}\n(.*\n)*Press Ctrl-C to stop Studio\\.\n(.*\n)*Studio stopped\\.\n$`));

    const relative = startStudio(project, ["--no-open", "--cwd", path.relative(parent, project)], { home: home(), cwd: parent, cwdArgument: false });
    await relative.address();
    expect(relative.output()).toContain(`Studio is running for the project at "${project}".`);
    expect((await stop(relative)).code).toBe(0);
  });

  it("listens on the loopback address only: the port answers on 127.0.0.1 and is refused on every other address of the machine (AC-006)", async () => {
    const project = await initializedProject();
    const instance = startStudio(project, [], { home: home() });
    const port = await instance.port();
    expect(new URL(await instance.address()).hostname).toBe("127.0.0.1");
    expect(await accepts(port)).toBe(true);
    const others = Object.values(os.networkInterfaces())
      .flat()
      .filter((entry) => entry !== undefined && !entry.internal && entry.family === "IPv4")
      .map((entry) => entry?.address ?? "");
    for (const other of others) expect(await accepts(port, other), other).toBe(false);
    expect(await accepts(port, "::1")).toBe(false);
    await stop(instance);
  });

  it("without --port reports the port it is bound to and answers on it; two projects report different ports (AC-007)", async () => {
    const [a, b] = [await initializedProject(), await initializedProject()];
    const first = startStudio(a, [], { home: home() });
    const second = startStudio(b, [], { home: home() });
    const [portA, portB] = [await first.port(), await second.port()];
    expect(portA).not.toBe(portB);
    for (const port of [portA, portB]) {
      const answer = await rawExchange(port, `GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nConnection: close\r\n\r\n`);
      expect(answer).toMatch(/^HTTP\/1\.1 \d{3} /);
    }
    await Promise.all([stop(first), stop(second)]);
  });

  it("with --port N for a free N listens on exactly N (AC-008)", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const instance = startStudio(project, ["--port", String(port)], { home: home() });
    expect(await instance.address()).toBe(`http://127.0.0.1:${port}/`);
    expect(await accepts(port)).toBe(true);
    await stop(instance);
  });
});

describe("Phase A refusals leave nothing behind (AC-005, AC-042)", () => {
  it("fails in a directory that is not initialized, has .rdd without a manifest, or is a subdirectory of an initialized project, with the shared message and a byte-identical tree", async () => {
    const empty = scratch();
    const noManifest = scratch();
    mkdirSync(path.join(noManifest, ".rdd"));
    const project = await initializedProject();
    const subdirectory = path.join(project, "knowledge");
    mkdirSync(subdirectory, { recursive: true });
    for (const root of [empty, noManifest, subdirectory]) {
      const before = treeSnapshot(root);
      const projectBefore = treeSnapshot(project);
      const result = await exec(binPath, ["--cwd", root, "studio"], { env: cleanEnv({ HOME: home() }) });
      expect(result).toMatchObject({ code: 1, stdout: "", stderr: NOT_INITIALIZED });
      expect(treeSnapshot(root)).toEqual(before);
      expect(treeSnapshot(project)).toEqual(projectBefore);
      expect(existsSync(path.join(root, LOCK))).toBe(false);
    }
  });

  it("fails with Core's invalid-manifest failure for an unusable manifest, with nothing created", async () => {
    const project = await initializedProject();
    writeFileSync(path.join(project, ".rdd", "manifest.json"), "{ not json");
    const before = treeSnapshot(project);
    const result = await exec(binPath, ["--cwd", project, "studio"], { env: cleanEnv({ HOME: home() }) });
    expect(result.code).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/^rdd: error: /);
    cleanOutcome(result);
    expect(treeSnapshot(project)).toEqual(before);
    expect(existsSync(path.join(project, LOCK))).toBe(false);
  });
});

describe("port conflicts and the transaction (AC-009, AC-010, AC-017)", () => {
  it("with --port N held by an unrelated loopback listener fails naming N, uses no other port, disturbs nobody and leaves no file", async () => {
    const project = await initializedProject();
    const occupant = await occupy();
    const before = treeSnapshot(project);
    const result = await exec(binPath, ["--cwd", project, "studio", "--port", String(occupant.port)], { env: cleanEnv({ HOME: home() }) });
    expect(result).toMatchObject({ code: 1, stdout: "" });
    expect(result.stderr).toBe(`rdd: error: port ${occupant.port} is not available; omit --port to let the system choose a port, or choose another one\n`);
    expect(await occupant.answers()).toBe("occupant\n");
    expect(treeSnapshot(project)).toEqual(before);
    expect(existsSync(path.join(project, LOCK))).toBe(false);
    await occupant.close();
  });

  it("a conflict that arises between the claim and the bind ends as a port failure, never as a running instance (AC-010)", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const base = scratch();
    const handshake = path.join(base, "paused");
    const release = path.join(base, "release");
    const instance = startStudio(project, ["--port", String(port)], { command: "studio-paused", home: home(), env: { RDD_FIXTURE_PAUSE: "claimed", RDD_FIXTURE_HANDSHAKE: handshake, RDD_FIXTURE_RELEASE: release } });
    await waitFor(handshake);
    expect(existsSync(path.join(project, LOCK))).toBe(true);
    const occupant = await occupy(port);
    writeFileSync(release, "");
    const result = await instance.done;
    expect(result.code).toBe(1);
    expect(result.stderr).toBe(`rdd: error: port ${port} is not available; omit --port to let the system choose a port, or choose another one\n`);
    expect(result.stdout).not.toContain("Studio is running");
    expect(await occupant.answers()).toBe("occupant\n");
    expect(existsSync(path.join(project, LOCK))).toBe(false);
    await occupant.close();
  });

  it("fails when the project-local state cannot be written, saying why, after the rollback (AC-017)", async () => {
    if (process.getuid?.() === 0) return;
    const project = await initializedProject();
    const directory = path.join(project, ".rdd");
    const before = treeSnapshot(project);
    chmodSync(directory, 0o555);
    try {
      const result = await exec(binPath, ["--cwd", project, "studio"], { env: cleanEnv({ HOME: home() }) });
      expect(result).toMatchObject({ code: 1, stdout: "" });
      expect(result.stderr).toBe('rdd: error: Studio cannot ensure that it is the only instance for this project: ".rdd/studio.lock" cannot be used (EACCES)\n');
    } finally {
      chmodSync(directory, 0o755);
    }
    expect(treeSnapshot(project)).toEqual(before);
  });
});

describe("one instance per project (AC-011, AC-012, AC-013, AC-014, AC-015, AC-016)", () => {
  it("a second launch fails naming the running address and process, also through a link and a relative --cwd, and the first keeps serving (AC-011, AC-012)", async () => {
    const project = await initializedProject();
    const parent = scratch();
    const link = path.join(parent, "link");
    symlinkSync(project, link);
    const first = startStudio(project, [], { home: home() });
    const address = await first.address();
    const port = await first.port();
    const pid = first.child.pid;
    const message = `rdd: error: Studio is already running for this project at ${address} (process ${pid})\n`;
    for (const launch of [
      () => exec(binPath, ["--cwd", project, "studio"], { env: cleanEnv({ HOME: home() }) }),
      () => exec(binPath, ["--cwd", link, "studio"], { env: cleanEnv({ HOME: home() }) }),
      () => exec(binPath, ["--cwd", path.relative(parent, project), "studio"], { env: cleanEnv({ HOME: home() }), cwd: parent }),
    ]) {
      expect(await launch()).toMatchObject({ code: 1, stdout: "", stderr: message });
    }
    expect(first.child.exitCode).toBeNull();
    expect(await accepts(port)).toBe(true);
    expect(JSON.parse(readFileSync(path.join(project, LOCK), "utf8"))).toEqual({ format: 1, pid, address });
    await stop(first);
  });

  it.each([2, 4, 8])("%i processes released at the same instant for the same project: exactly one serves in each of 10 rounds, the others fail per FR-008 (AC-013)", async (count) => {
    for (let round = 0; round < 10; round++) {
      const project = await initializedProject();
      const base = scratch();
      const release = path.join(base, "release");
      const starters = Array.from({ length: count }, (_, index) => {
        const handshake = path.join(base, `paused-${index}`);
        const instance = startStudio(project, [], { command: "studio-paused", home: home(), env: { RDD_FIXTURE_PAUSE: "before-claim", RDD_FIXTURE_HANDSHAKE: handshake, RDD_FIXTURE_RELEASE: release } });
        return { instance, handshake };
      });
      for (const { handshake } of starters) await waitFor(handshake);
      writeFileSync(release, "");
      // Losers end by themselves; the winner serves until stopped.
      const losers: Array<Awaited<(typeof starters)[number]["instance"]["done"]>> = [];
      await Promise.race(starters.map(({ instance }) => instance.address().catch(() => undefined)));
      for (let i = 0; i < 500 && starters.filter(({ instance }) => instance.child.exitCode === null && instance.child.signalCode === null).length > 1; i++) await sleep(20);
      const running = starters.filter(({ instance }) => instance.child.exitCode === null && instance.child.signalCode === null);
      expect(running, `round ${round} of ${count}`).toHaveLength(1);
      const winner = running[0]?.instance;
      for (const { instance } of starters) if (instance !== winner) losers.push(await instance.done);
      for (const loser of losers) {
        expect(loser.code).toBe(1);
        expect(loser.stderr).toMatch(/^rdd: error: Studio is already (running|starting|running or starting) for this project/);
        expect(loser.stdout).not.toContain("Studio is running");
      }
      expect(losers).toHaveLength(count - 1);
      expect((await stop(winner as NonNullable<typeof winner>)).code).toBe(0);
      expect(existsSync(path.join(project, LOCK))).toBe(false);
    }
  });

  it("creates nothing outside the project in an empty home and temporary directory, and an instance of one project is not discoverable from another (AC-014)", async () => {
    const [a, b] = [await initializedProject(), await initializedProject()];
    const homeA = home();
    const tmpA = scratch();
    const first = startStudio(a, [], { home: homeA, env: { TMPDIR: tmpA } });
    const addressA = await first.address();
    const second = startStudio(b, [], { home: home() });
    await second.address();
    expect(readdirSync(homeA)).toEqual([]);
    // The one thing a running instance may make there is the private attachments area of the approved Project isolation exception (Story 011): exactly this per-user folder, nothing else, and none of it left after the stop (asserted below).
    expect(readdirSync(tmpA)).toEqual([`rdd-studio-attachments-${process.getuid?.() ?? 0}`]);
    expect(JSON.parse(readFileSync(path.join(b, LOCK), "utf8")).address).not.toBe(addressA);
    expect(readFileSync(path.join(b, LOCK), "utf8")).not.toContain(a);
    await Promise.all([stop(first), stop(second)]);
    expect(readdirSync(homeA)).toEqual([]);
    expect(readdirSync(tmpA)).toEqual([]);
  });

  it("starts normally after SIGKILL, whatever a leftover record names, and signals nobody (AC-015, EC-12)", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const first = startStudio(project, ["--port", String(port)], { home: home() });
    await first.address();
    first.child.kill("SIGKILL");
    await first.done;
    expect(existsSync(path.join(project, LOCK))).toBe(true);

    const bystander = startStudio(await initializedProject(), [], { home: home() });
    await bystander.address();
    const unrelated = await occupy();
    const bystanderPid = bystander.child.pid ?? 0;
    const records = [
      JSON.stringify({ format: 1, pid: 999999, address: `http://127.0.0.1:${unrelated.port}/` }),
      JSON.stringify({ format: 1, pid: bystanderPid, address: `http://127.0.0.1:${unrelated.port}/` }),
    ];
    for (const record of records) {
      writeFileSync(path.join(project, LOCK), record);
      const next = startStudio(project, ["--port", String(port)], { home: home() });
      expect(await next.address()).toBe(`http://127.0.0.1:${port}/`);
      expect(JSON.parse(readFileSync(path.join(project, LOCK), "utf8")).pid).toBe(next.child.pid);
      expect(alive(bystanderPid)).toBe(true);
      expect(await unrelated.answers()).toBe("occupant\n");
      expect((await stop(next)).code).toBe(0);
    }
    await unrelated.close();
    await stop(bystander);
  });

  it("two projects, one inside the other's tree, run together and end independently (AC-016, server side)", async () => {
    const outer = await initializedProject();
    const inner = path.join(outer, "inner");
    mkdirSync(inner);
    const innerTemplate = await initializedProject();
    for (const entry of readdirSync(innerTemplate)) cpSync(path.join(innerTemplate, entry), path.join(inner, entry), { recursive: true });
    const first = startStudio(outer, [], { home: home() });
    const second = startStudio(inner, [], { home: home() });
    const [portOuter, portInner] = [await first.port(), await second.port()];
    expect(portOuter).not.toBe(portInner);
    expect(second.output()).toContain(`"${inner}"`);
    expect((await stop(first)).code).toBe(0);
    expect(await accepts(portInner)).toBe(true);
    expect(existsSync(path.join(inner, LOCK))).toBe(true);
    expect((await stop(second)).code).toBe(0);
  });
});

describe("endings (AC-034 to AC-039, EC-3, EC-7, EC-9)", () => {
  it.each(["SIGINT", "SIGTERM", "SIGHUP"] as const)("%s: shuts down with exit 0 within the limit, closes idle connections, frees the port and removes the state (AC-034, AC-037)", async (signal) => {
    const project = await initializedProject();
    const port = await freePort();
    const before = treeSnapshot(project);
    const instance = startStudio(project, ["--port", String(port)], { home: home() });
    await instance.address();
    const idle = net.connect({ host: "127.0.0.1", port });
    await new Promise<void>((resolve) => idle.once("connect", () => resolve()));
    idle.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`);
    await sleep(100);
    idle.resume();
    const closed = new Promise<void>((resolve) => (idle.destroyed ? resolve() : idle.once("close", () => resolve())));
    const started = Date.now();
    const finished = await stop(instance, signal);
    expect(Date.now() - started).toBeLessThan(5000);
    expect(finished).toMatchObject({ code: 0, signal: null, stderr: "" });
    expect(finished.stdout.endsWith("Studio stopped.\n")).toBe(true);
    await closed;
    expect(await accepts(port)).toBe(false);
    expect(existsSync(path.join(project, LOCK))).toBe(false);
    expect(treeSnapshot(project)).toEqual(before);
    const again = startStudio(project, ["--port", String(port)], { home: home() });
    expect(await again.address()).toBe(`http://127.0.0.1:${port}/`);
    await stop(again);
  });

  it("closes a client that does not cooperate after the grace period, still within the limit (AC-034)", async () => {
    const project = await initializedProject();
    const instance = startStudio(project, [], { home: home() });
    const port = await instance.port();
    // A request whose headers never finish: it is not idle, so only the grace period ends it.
    const stuck = net.connect({ host: "127.0.0.1", port });
    await new Promise<void>((resolve) => stuck.once("connect", () => resolve()));
    stuck.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nX-Slow: `);
    stuck.on("error", () => undefined);
    await sleep(100);
    const started = Date.now();
    const finished = await stop(instance);
    const elapsed = Date.now() - started;
    expect(finished.code).toBe(0);
    expect(elapsed).toBeLessThan(5000);
    expect(stuck.destroyed || stuck.readyState !== "open").toBe(true);
  });

  it("a second signal during shutdown ends the process at once and still releases the claim (AC-035)", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const instance = startStudio(project, ["--port", String(port)], { home: home() });
    await instance.address();
    const stuck = net.connect({ host: "127.0.0.1", port });
    await new Promise<void>((resolve) => stuck.once("connect", () => resolve()));
    stuck.on("error", () => undefined);
    stuck.write(`GET / HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nX-Slow: `);
    await sleep(100);
    instance.child.kill("SIGTERM");
    await sleep(300);
    const started = Date.now();
    instance.child.kill("SIGTERM");
    const finished = await instance.done;
    expect(Date.now() - started).toBeLessThan(1500);
    expect(finished).toMatchObject({ code: null, signal: "SIGTERM" });
    expect(existsSync(path.join(project, LOCK))).toBe(false);
    expect(await accepts(port)).toBe(false);
    const again = startStudio(project, ["--port", String(port)], { home: home() });
    expect(await again.address()).toBe(`http://127.0.0.1:${port}/`);
    await stop(again);
  });

  describe.each(["before-claim", "claimed", "bound", "ready-before-open"] as const)("a signal at the %s step", (point) => {
    it.each(["SIGINT", "SIGTERM", "SIGHUP"] as const)("%s ends as an interruption and leaves no listener and no state (AC-035)", async (signal) => {
      const project = await initializedProject();
      const port = await freePort();
      const base = scratch();
      const handshake = path.join(base, "paused");
      const before = treeSnapshot(project);
      const instance = startStudio(project, ["--port", String(port)], { command: "studio-paused", home: home(), env: { RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake } });
      await waitFor(handshake);
      const finished = await stop(instance, signal);
      expect(finished.stderr).toBe(`rdd: error: Studio was not started: the run was interrupted (${signal})\n`);
      expect(finished.stdout).not.toContain("Studio is running");
      expect(finished).toMatchObject(signal === "SIGTERM" ? { code: null, signal: "SIGTERM" } : { code: 130, signal: null });
      expect(await accepts(port)).toBe(false);
      expect(existsSync(path.join(project, LOCK))).toBe(false);
      expect(treeSnapshot(project)).toEqual(before);
    });
  });

  it("a failure injected after start ends the instance with cleanup and exit 1, no stack trace, no listener, no state (AC-036, AC-037, AC-038)", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const base = scratch();
    const [serving, resource, release] = ["serving", "resource", "release"].map((name) => path.join(base, name)) as [string, string, string];
    const instance = startStudio(project, ["--port", String(port)], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_SERVING: serving, RDD_FIXTURE_RESOURCE: resource, RDD_FIXTURE_FAIL: "ECONNRESET", RDD_FIXTURE_RELEASE: release } });
    await waitFor(serving);
    writeFileSync(release, "");
    const finished = await instance.done;
    expect(finished).toMatchObject({ code: 1, signal: null });
    expect(finished.stderr).toBe("rdd: error: Studio stopped because of an unexpected server failure (ECONNRESET)\n");
    cleanOutcome(finished);
    expect(readFileSync(resource, "utf8")).toBe("disposed");
    expect(await accepts(port)).toBe(false);
    expect(existsSync(path.join(project, LOCK))).toBe(false);
  });

  it("ends a test-registered resource on every graceful ending, for each signal (AC-038)", async () => {
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
      const project = await initializedProject();
      const base = scratch();
      const [serving, resource] = ["serving", "resource"].map((name) => path.join(base, name)) as [string, string];
      const instance = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_SERVING: serving, RDD_FIXTURE_RESOURCE: resource } });
      await waitFor(serving);
      expect((await stop(instance, signal)).code).toBe(0);
      expect(readFileSync(resource, "utf8")).toBe("disposed");
    }
  });

  it("serves its launch-time identity when the project directory is renamed, and still stops with exit 0 (EC-3)", async () => {
    const project = await initializedProject();
    const parent = scratch();
    const moved = path.join(parent, "moved");
    const instance = startStudio(project, [], { home: home() });
    const port = await instance.port();
    renameSync(project, moved);
    expect(await accepts(port)).toBe(true);
    const finished = await stop(instance);
    expect(finished).toMatchObject({ code: 0, stderr: "" });
  });

  it("keeps serving when standard output closes, and the usual ending still works (EC-7)", async () => {
    const project = await initializedProject();
    const instance = startStudio(project, [], { home: home() });
    const port = await instance.port();
    instance.child.stdout?.destroy();
    await sleep(100);
    expect(await accepts(port)).toBe(true);
    const finished = await stop(instance);
    expect(finished.code).toBe(0);
    expect(existsSync(path.join(project, LOCK))).toBe(false);
  });

  it("a launch that overlaps an ending never sees the port held by the ending instance: it fails as already running or it serves (EC-9)", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const first = startStudio(project, ["--port", String(port)], { home: home() });
    await first.address();
    first.child.kill("SIGTERM");
    const second = startStudio(project, ["--port", String(port)], { home: home() });
    const ended = await first.done;
    expect(ended.code).toBe(0);
    for (let i = 0; i < 500 && second.child.exitCode === null && !/Address: /.test(second.output()); i++) await sleep(20);
    if (second.child.exitCode === null) {
      expect(await second.address()).toBe(`http://127.0.0.1:${port}/`);
      expect((await stop(second)).code).toBe(0);
    } else {
      const finished = await second.done;
      expect(finished.code).toBe(1);
      expect(finished.stderr).toMatch(/^rdd: error: Studio is already (running|starting|running or starting) for this project/);
    }
    expect(existsSync(path.join(project, LOCK))).toBe(false);
  });
});

describe("the project is read-only toward Studio (AC-039)", () => {
  it("leaves the tree byte-identical after a clean stop, adds only the runtime state while running, and never changes `rdd validate`", async () => {
    const project = await initializedProject();
    const environment = cleanEnv({ HOME: home() });
    const validate = (): Promise<Awaited<ReturnType<typeof exec>>> => exec(binPath, ["--cwd", project, "validate"], { env: environment });
    const before = treeSnapshot(project);
    const validated = await validate();
    const instance = startStudio(project, [], { home: home() });
    await instance.address();
    const during = treeSnapshot(project);
    expect(during.map((line) => line.split("|")[0]).filter((name) => !before.some((line) => line.startsWith(`${name}|`)))).toEqual([LOCK]);
    expect(await validate()).toEqual(validated);
    await stop(instance);
    expect(treeSnapshot(project)).toEqual(before);

    const killed = startStudio(project, [], { home: home() });
    await killed.address();
    killed.child.kill("SIGKILL");
    await killed.done;
    expect(existsSync(path.join(project, LOCK))).toBe(true);
    expect(await validate()).toEqual(validated);
  });

  it("behaves the same with and without a .git directory and never runs a process named git", async () => {
    const tripwire = scratch();
    const marker = path.join(tripwire, "git-was-run");
    writeFileSync(path.join(tripwire, "git"), `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
    chmodSync(path.join(tripwire, "git"), 0o755);
    const env = { PATH: `${tripwire}${path.delimiter}${process.env["PATH"] ?? ""}` };
    const outputs: string[] = [];
    for (const withGit of [false, true]) {
      const project = await initializedProject();
      if (withGit) mkdirSync(path.join(project, ".git"));
      const instance = startStudio(project, [], { home: home(), env });
      await instance.address();
      const finished = await stop(instance);
      expect(finished.code).toBe(0);
      outputs.push(finished.stdout.replace(project, "<root>").replace(/:\d+\//g, ":<port>/").replace(/key=[A-Za-z0-9_-]{43}/g, "key=<key>"));
    }
    expect(outputs[0]).toBe(outputs[1]);
    expect(existsSync(marker)).toBe(false);
  });
});

describe("output and the credential (AC-019, AC-025)", () => {
  const LAUNCH = /http:\/\/127\.0\.0\.1:\d+\/launch\?key=([A-Za-z0-9_-]{43})/;

  it("prints the root, the credential-free address and how to stop; the launch address only with --no-open or after a failed open; no escape sequence", async () => {
    const project = await initializedProject();
    const quiet = startStudio(project, ["--no-open"], { home: home() });
    const address = await quiet.address();
    expect(quiet.output()).toMatch(new RegExp(`^Studio is running for the project at "${project}"\\.\nAddress: ${address}\nOpen this address in your browser to start \\(it works once\\): http://127\\.0\\.0\\.1:\\d+/launch\\?key=[A-Za-z0-9_-]{43}\nPress Ctrl-C to stop Studio\\.\n$`));
    const quietDone = await stop(quiet);
    expect(quietDone.stdout).not.toContain("\u001b");

    // With an opener that succeeds the output has no launch address; with one that fails it says so in one line and prints it.
    const opened = startStudio(project, [], { command: "studio-seams", home: home() });
    await opened.address();
    for (let i = 0; i < 200 && !/browser was opened/.test(opened.output()); i++) await sleep(20);
    expect(opened.output()).toBe(`Studio is running for the project at "${project}".\nAddress: ${await opened.address()}\nPress Ctrl-C to stop Studio.\nThe browser was opened.\n`);
    expect(opened.output()).not.toContain("?key=");
    expect((await stop(opened)).code).toBe(0);
    const failing = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER: "fail" } });
    await failing.address();
    for (let i = 0; i < 200 && !/could not be opened/.test(failing.output()); i++) await sleep(20);
    expect(failing.output()).toMatch(/The browser could not be opened \(fixture opener failed\)\.\nOpen this address in your browser to start \(it works once\): http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43}\n$/);
    const failingDone = await stop(failing);
    expect(failingDone.code).toBe(0);
    expect(failingDone.stdout).not.toContain("\u001b");
    cleanOutcome(failingDone);
  });

  it("reads no standard input: a closed, an open and a non-terminal input behave the same", async () => {
    const project = await initializedProject();
    const { spawn } = await import("node:child_process");
    const outputs: string[] = [];
    for (const stdin of ["ignore", "pipe"] as const) {
      const child = spawn(process.execPath, [binPath, "--cwd", project, "studio", "--no-open"], { env: cleanEnv({ HOME: home() }), stdio: [stdin, "pipe", "pipe"] });
      let seen = "";
      child.stdout?.on("data", (chunk: Buffer) => (seen += chunk.toString()));
      for (let i = 0; i < 500 && !seen.includes("Press Ctrl-C"); i++) await sleep(20);
      expect(seen).toContain("Press Ctrl-C to stop Studio.");
      if (stdin === "pipe") child.stdin?.write("some input that must never be read\n");
      await sleep(100);
      expect(child.exitCode).toBeNull();
      child.kill("SIGTERM");
      await new Promise((resolve) => child.once("close", resolve));
      outputs.push(seen.replace(/:\d+\//g, ":<port>/").replace(/key=[A-Za-z0-9_-]{43}/, "key=<key>"));
    }
    expect(outputs[0]).toBe(outputs[1]);
  });

  it("runs under a terminal: prints how to stop, and Ctrl-C ends it with status 0 and 'Studio stopped.'", async () => {
    const project = await initializedProject();
    const pty = runUnderPty([process.execPath, binPath, "--cwd", project, "studio", "--no-open"], { env: cleanEnv({ HOME: home() }) });
    for (let i = 0; i < 1000 && !existsSync(path.join(project, LOCK)); i++) await sleep(20);
    await sleep(300);
    pty.type("\u0003");
    const ended = await pty.ended;
    expect(ended.status).toBe(0);
    expect(ended.output).toContain("Press Ctrl-C to stop Studio.");
    expect(ended.output).toContain("Studio stopped.");
    expect(ended.output).not.toContain("\u001b");
    expect(existsSync(path.join(project, LOCK))).toBe(false);
  });

  it("uses a different credential for each launch, and the credential is in no project file, no runtime state, no error output and no process argument (AC-025)", async () => {
    const keys: string[] = [];
    for (let launch = 0; launch < 2; launch++) {
      const project = await initializedProject();
      const instance = startStudio(project, ["--no-open"], { home: home() });
      await instance.address();
      const key = LAUNCH.exec(instance.output())?.[1] ?? "";
      expect(key).toHaveLength(43);
      expect(Buffer.from(key, "base64url")).toHaveLength(32);
      keys.push(key);
      expect(readFileSync(path.join(project, LOCK), "utf8")).not.toContain(key);
      const { execFileSync } = await import("node:child_process");
      expect(execFileSync("ps", ["-o", "command=", "-p", String(instance.child.pid)], { encoding: "utf8" })).not.toContain(key);
      const walk = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(directory, entry.name)) : [path.join(directory, entry.name)]));
      for (const file of walk(project)) expect(readFileSync(file).includes(key), file).toBe(false);
      const finished = await stop(instance);
      expect(finished.stderr).not.toContain(key);
      expect(finished.stdout.split(key).length - 1).toBe(1);
    }
    expect(new Set(keys).size).toBe(2);
    for (const key of keys) {
      expect(key).not.toMatch(/^\d+$/);
      expect(key).not.toContain(String(process.pid));
    }
  });
});

describe("the browser opener (AC-018, AC-020, AC-025)", () => {
  function stand(body: (record: string) => string): { file: string; record: string } {
    const directory = scratch("rdd-studio-open-");
    const file = path.join(directory, "open");
    const record = path.join(directory, "record");
    writeFileSync(file, `#!/bin/sh\n${body(record)}\n`);
    chmodSync(file, 0o755);
    return { file, record };
  }

  it("asks for the browser exactly once, after the port accepts connections, with the launch address, and never with --no-open (AC-018)", async () => {
    const project = await initializedProject();
    const base = scratch();
    const record = path.join(base, "opened");
    const opening = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER_RECORD: record } });
    const address = await opening.address();
    await waitFor(record);
    await sleep(150);
    const calls = readFileSync(record, "utf8").trim().split("\n").map((line) => JSON.parse(line) as { launchAddress: string; accepting: boolean });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.accepting).toBe(true);
    expect(calls[0]?.launchAddress.startsWith(address)).toBe(true);
    expect((await stop(opening)).code).toBe(0);

    const quietRecord = path.join(base, "quiet");
    const quiet = startStudio(project, ["--no-open"], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER_RECORD: quietRecord } });
    await quiet.address();
    await sleep(300);
    expect(existsSync(quietRecord)).toBe(false);
    await stop(quiet);
  });

  it("does not wait for the browser: an opener that never returns leaves the instance serving at once, and stopping still works (AC-020)", async () => {
    const project = await initializedProject();
    const instance = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER: "hang" } });
    const port = await instance.port();
    expect(await accepts(port)).toBe(true);
    await sleep(200);
    expect(instance.output()).not.toContain("?key=");
    const finished = await stop(instance);
    expect(finished).toMatchObject({ code: 0, signal: null, stderr: "" });
  });

  it.each([
    ["missing", (): string => path.join(scratch(), "no-such-opener"), /The browser could not be opened \(the opener is missing\)\./],
    ["exiting non-zero", (): string => stand(() => "exit 3").file, /The browser could not be opened \(the opener exited with status 3\)\./],
    ["never returning", (): string => stand((record) => `echo $$ > '${record}'; exec sleep 60`).file, /The browser could not be opened \(the opener did not return within 300 ms\)\./],
  ])("an opener that is %s leaves the instance serving, prints the launch address, and does not change the exit status (AC-020)", async (_label, executable, message) => {
    const project = await initializedProject();
    const instance = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER: `system:${executable()}`, RDD_FIXTURE_OPENER_LIMIT: "300" } });
    const port = await instance.port();
    for (let i = 0; i < 300 && !message.test(instance.output()); i++) await sleep(20);
    expect(instance.output()).toMatch(message);
    expect(instance.output()).toMatch(/Open this address in your browser to start \(it works once\): http:\/\/127\.0\.0\.1:\d+\/launch\?key=[A-Za-z0-9_-]{43}\n$/);
    expect(await accepts(port)).toBe(true);
    const finished = await stop(instance);
    expect(finished).toMatchObject({ code: 0, signal: null, stderr: "" });
    cleanOutcome(finished);
  });

  it("passes the launch address to the system's opener as its only argument, and the credential is in no other process argument (AC-025)", async () => {
    const project = await initializedProject();
    const { file, record } = stand((r) => `printf '%s\\n' "$#" "$1" >> '${r}'`);
    const instance = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER: `system:${file}` } });
    const address = await instance.address();
    await waitFor(record);
    await sleep(100);
    const lines = readFileSync(record, "utf8").trim().split("\n");
    expect(lines[0]).toBe("1");
    expect(lines[1]).toMatch(new RegExp(`^${address.replace(/[./]/g, "\\$&")}launch\\?key=[A-Za-z0-9_-]{43}$`));
    const { execFileSync } = await import("node:child_process");
    const key = new URL(lines[1] ?? "").searchParams.get("key") ?? "";
    expect(execFileSync("ps", ["-o", "command=", "-p", String(instance.child.pid)], { encoding: "utf8" })).not.toContain(key);
    expect(instance.output()).not.toContain(key);
    await stop(instance);
  });

  it("ends the opener's process with the instance (AC-037)", async () => {
    const project = await initializedProject();
    const { file, record } = stand((r) => `echo $$ > '${r}'; exec sleep 60`);
    const instance = startStudio(project, [], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER: `system:${file}`, RDD_FIXTURE_OPENER_LIMIT: "60000" } });
    await instance.address();
    await waitFor(record);
    const pid = Number(readFileSync(record, "utf8").trim());
    expect(alive(pid)).toBe(true);
    expect((await stop(instance)).code).toBe(0);
    for (let i = 0; i < 100 && alive(pid); i++) await sleep(20);
    expect(alive(pid)).toBe(false);
  });
});

describe("no connection to a non-loopback address (AC-040, NFR-1)", () => {
  it("starts, answers a request and a channel exchange, and shuts down unchanged inside the loopback-permitting block", async () => {
    const block = await loopbackBlock();
    if (process.platform === "darwin") expect(block.effective, block.steps.filter((step) => !step.passed).map((step) => step.detail).join("; ")).toBe(true);
    const project = await initializedProject();
    const instance = startStudio(project, [], { home: home(), blocked: block.effective });
    const port = await instance.port();
    const cookie = await openLaunch(await launchAddressOf(instance));
    expect((await http(port, { target: "/api/project", headers: [`Cookie: ${cookie}`] })).status).toBe(200);
    const channel = await openChannel(port, [`Origin: http://127.0.0.1:${port}`, `Cookie: ${cookie}`]);
    expect(channel.status).toBe(101);
    await sleep(100);
    expect(channel.frames[0]).toMatch(/"type":"hello"/);
    const finished = await stop(instance);
    expect(await channel.closed).toEqual({ code: 4001, reason: "stopped" });
    expect(finished).toMatchObject({ code: 0, signal: null, stderr: "" });
    channel.socket.destroy();
  });
});
