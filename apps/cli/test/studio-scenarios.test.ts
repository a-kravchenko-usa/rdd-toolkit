import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loopbackBlock } from "./network-block.js";
import { binPath, cleanEnv, exec, fixturePath } from "./process-helpers.js";
import { alive } from "./process-helpers.js";
import { FIXED_REFUSAL, accepts, cleanOutcome, cleanup, freePort, headerOf, http, initializedProject, launchAddressOf, occupy, openChannel, openLaunch, scratch, startStudio, treeSnapshot, waitFor } from "./studio-helpers.js";

// Story v2/002: the behavioral scenarios of plan §7.3, translated into deterministic process tests.
// The built `rdd` (or the fixture CLI where a seam is needed) runs the command; raw clients send the bytes.

vi.setConfig({ testTimeout: 60_000 });
afterEach(cleanup);

const LOCK = path.join(".rdd", "studio.lock");
const home = (): string => scratch("rdd-studio-home-");
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

describe("SC-002: two projects at once, and a second launch for the same project [Happy Path]", () => {
  it("keeps the instances apart, refuses a second launch with the running address, and leaves the other serving when one stops", async () => {
    const outer = await initializedProject();
    const inner = path.join(outer, "inner");
    mkdirSync(inner);
    const innerTemplate = await initializedProject();
    for (const entry of readdirSync(innerTemplate)) cpSync(path.join(innerTemplate, entry), path.join(inner, entry), { recursive: true });

    const a = startStudio(outer, ["--no-open"], { home: home() });
    const b = startStudio(inner, ["--no-open"], { home: home() });
    const [portA, portB] = [await a.port(), await b.port()];
    expect(portA).not.toBe(portB);
    const [cookieA, cookieB] = [await openLaunch(await launchAddressOf(a)), await openLaunch(await launchAddressOf(b))];

    // Each page shows its own project.
    const identityA = JSON.parse((await http(portA, { target: "/api/project", headers: [`Cookie: ${cookieA}`] })).body) as { name: string; root: string; instance: string };
    const identityB = JSON.parse((await http(portB, { target: "/api/project", headers: [`Cookie: ${cookieB}`] })).body) as { name: string; root: string; instance: string };
    expect(identityA).toMatchObject({ name: path.basename(outer), root: outer });
    expect(identityB).toMatchObject({ name: "inner", root: inner });
    expect(identityA.instance).not.toBe(identityB.instance);

    // Each instance refuses the other's cookie, the other's launch key and the other's origin, over HTTP and over the channel.
    const keyA = new URL(await launchAddressOf(a)).searchParams.get("key") ?? "";
    for (const [port, foreignCookie, foreignOrigin, foreignKey] of [
      [portB, cookieA, `http://127.0.0.1:${portA}`, keyA],
      [portA, cookieB, `http://127.0.0.1:${portB}`, new URL(await launchAddressOf(b)).searchParams.get("key") ?? ""],
    ] as const) {
      for (const headers of [[`Cookie: ${foreignCookie}`], [`Cookie: ${foreignCookie}`, `Origin: ${foreignOrigin}`], [`Cookie: ${cookieA.split("=")[0]}=${foreignCookie.split("=")[1]}`]]) {
        const reply = await http(port, { target: "/api/project", headers });
        expect(reply.status).toBe(403);
        expect(reply.body).toBe(FIXED_REFUSAL);
      }
      expect((await http(port, { target: `/launch?key=${foreignKey}` })).status).toBe(403);
      const channel = await openChannel(port, [`Origin: ${foreignOrigin}`, `Cookie: ${foreignCookie}`]);
      expect(channel.status).toBe(403);
      channel.socket.destroy();
    }
    const channelB = await openChannel(portB, [`Origin: http://127.0.0.1:${portB}`, `Cookie: ${cookieB}`]);
    expect(channelB.status).toBe(101);

    // A third launch for A, reached with a relative --cwd, fails naming A's address and process, and starts nothing.
    const record = readFileSync(path.join(outer, LOCK), "utf8");
    const third = await exec(binPath, ["--cwd", path.relative(path.dirname(outer), outer), "studio"], { cwd: path.dirname(outer), env: cleanEnv({ HOME: home() }) });
    expect(third).toMatchObject({ code: 1, stdout: "" });
    expect(third.stderr).toBe(`rdd: error: Studio is already running for this project at http://127.0.0.1:${portA}/ (process ${a.child.pid})\n`);
    expect(readFileSync(path.join(outer, LOCK), "utf8")).toBe(record);
    expect((await http(portA, { target: "/api/project", headers: [`Cookie: ${cookieA}`] })).status).toBe(200);

    // Stopping A leaves B serving, with its session and its channel.
    a.child.kill("SIGTERM");
    expect(await a.done).toMatchObject({ code: 0, signal: null });
    expect(existsSync(path.join(outer, LOCK))).toBe(false);
    expect((await http(portB, { target: "/api/project", headers: [`Cookie: ${cookieB}`] })).status).toBe(200);
    expect(channelB.socket.destroyed).toBe(false);
    channelB.socket.destroy();
    b.child.kill("SIGTERM");
    expect((await b.done).code).toBe(0);
  });
});

describe("SC-003: recovery after an instance is killed [Edge Case]", () => {
  it("starts again on the same port with no cleanup, rewrites the record, signals nobody, and refuses the old session and launch key", async () => {
    const project = await initializedProject();
    const port = await freePort();
    const base = scratch();
    const [serving, childFile] = ["serving", "child"].map((name) => path.join(base, name)) as [string, string];
    const first = startStudio(project, ["--port", String(port), "--no-open"], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_SERVING: serving, RDD_FIXTURE_CHILD: childFile } });
    await waitFor(serving);
    const launch = await launchAddressOf(first);
    const oldCookie = await openLaunch(launch);
    const oldKey = new URL(launch).searchParams.get("key") ?? "";
    expect((await http(port, { target: "/api/project", headers: [`Cookie: ${oldCookie}`] })).status).toBe(200);
    first.child.kill("SIGKILL");
    await first.done;
    const orphan = Number(readFileSync(childFile, "utf8"));
    expect(existsSync(path.join(project, LOCK))).toBe(true);

    // A leftover that names an unrelated live process and an unrelated listener.
    const bystander = startStudio(await initializedProject(), [], { home: home() });
    await bystander.address();
    const unrelated = await occupy();
    writeFileSync(path.join(project, LOCK), JSON.stringify({ format: 1, pid: bystander.child.pid, address: `http://127.0.0.1:${unrelated.port}/` }));

    const second = startStudio(project, ["--port", String(port), "--no-open"], { home: home() });
    expect(await second.address()).toBe(`http://127.0.0.1:${port}/`);
    expect(JSON.parse(readFileSync(path.join(project, LOCK), "utf8"))).toEqual({ format: 1, pid: second.child.pid, address: `http://127.0.0.1:${port}/` });
    expect(alive(bystander.child.pid ?? 0)).toBe(true);
    expect(alive(orphan)).toBe(true);
    expect(await unrelated.answers()).toBe("occupant\n");
    expect((await http(port, { target: "/api/project", headers: [`Cookie: ${oldCookie}`] })).status).toBe(403);
    expect((await http(port, { target: `/launch?key=${oldKey}` })).status).toBe(403);
    const newCookie = await openLaunch(await launchAddressOf(second));
    expect((await http(port, { target: "/api/project", headers: [`Cookie: ${newCookie}`] })).status).toBe(200);

    process.kill(orphan, "SIGKILL");
    await unrelated.close();
    second.child.kill("SIGTERM");
    bystander.child.kill("SIGTERM");
    expect((await second.done).code).toBe(0);
    await bystander.done;
  });
});

describe("SC-004: hostile requests reveal nothing and reach nothing [Guard]", () => {
  it("refuses every crafted request with the identical fixed body, exposes no project file, and keeps serving the legitimate session", async () => {
    const project = await initializedProject();
    writeFileSync(path.join(project, "AGENTS.md"), "PROJECT-FILE-CONTENT");
    mkdirSync(path.join(project, "knowledge", "fundamental"), { recursive: true });
    writeFileSync(path.join(project, "knowledge", "fundamental", "README.md"), "PROJECT-FILE-CONTENT");
    const instance = startStudio(project, ["--no-open"], { home: home() });
    const port = await instance.port();
    const launch = await launchAddressOf(instance);
    const cookie = await openLaunch(launch);
    const key = new URL(launch).searchParams.get("key") ?? "";
    const origin = `http://127.0.0.1:${port}`;
    const sessionValue = cookie.split("=")[1] ?? "";
    const refusedBody = async (headers: string[], options: { target?: string; method?: string; host?: string | null } = {}): Promise<void> => {
      const reply = await http(port, { ...options, headers });
      expect(reply.status, `${options.method ?? "GET"} ${options.target ?? "/"} ${headers.join(" | ")}`).toBeGreaterThanOrEqual(400);
      expect(reply.status).toBeLessThan(500);
      if ((options.method ?? "GET") !== "HEAD") expect(reply.body).toBe(FIXED_REFUSAL);
      for (const secret of [project, path.basename(project), sessionValue, key, "PROJECT-FILE-CONTENT", "access-control"]) expect(reply.raw.toLowerCase()).not.toContain(secret.toLowerCase());
    };

    // The valid session with each refused Host and each refused Origin.
    for (const host of [null, "", "example.net", `localhost:${port}`, `127.0.0.1:${port + 1}`, `0.0.0.0:${port}`, `[::1]:${port}`, `localhost.example.net:${port}`, `example.net.localhost:${port}`, "192.0.2.1"]) {
      await refusedBody([`Cookie: ${cookie}`, `Origin: ${origin}`], { host });
    }
    await refusedBody([`Cookie: ${cookie}`, `Host: 127.0.0.1:${port}`], { host: `127.0.0.1:${port}` });
    for (const bad of ["null", "http://example.net", `http://127.0.0.1:${port + 1}`, `http://localhost:${port}`, `https://127.0.0.1:${port}`, "http://[::1]:1"]) await refusedBody([`Cookie: ${cookie}`, `Origin: ${bad}`]);

    // Upgrades without an origin, with a null or foreign one, and without or with a wrong credential.
    for (const headers of [[`Cookie: ${cookie}`], [`Cookie: ${cookie}`, "Origin: null"], [`Cookie: ${cookie}`, "Origin: http://example.net"], [`Origin: ${origin}`], [`Origin: ${origin}`, `Cookie: ${cookie.slice(0, -1)}${cookie.endsWith("A") ? "B" : "A"}`]]) {
      const channel = await openChannel(port, headers);
      expect(channel.status, headers.join(" | ")).toBe(403);
      expect(channel.frames).toEqual([]);
      channel.socket.destroy();
    }

    // The used launch key again, and a missing, truncated or altered cookie.
    await refusedBody([], { target: `/launch?key=${key}` });
    await refusedBody([]);
    await refusedBody([`Cookie: ${cookie.slice(0, -1)}`]);
    await refusedBody([`Cookie: ${cookie.slice(0, -1)}${cookie.endsWith("A") ? "B" : "A"}`]);

    // Paths and methods with the valid session.
    for (const target of ["/../", "/%2e%2e/", "/%2f", "/%252e%252e/", "/assets\\studio.js", "/assets/studio.js%00", "/.rdd/manifest.json", "/AGENTS.md", "/knowledge/fundamental/README.md", "/knowledge/", "/nope"]) {
      const reply = await http(port, { target, headers: [`Cookie: ${cookie}`, `Origin: ${origin}`] });
      expect(reply.status, target).toBe(404);
      expect(reply.raw).not.toContain("PROJECT-FILE-CONTENT");
    }
    for (const method of ["HEAD", "OPTIONS", "POST", "PUT", "DELETE", "PATCH", "PROPFIND", "TRACE"]) {
      const reply = await http(port, { method, target: "/api/project", headers: [`Cookie: ${cookie}`, `Origin: ${origin}`] });
      expect([405, 200].includes(reply.status) || reply.status === 403, method).toBe(true);
      if (method !== "HEAD") expect(reply.body, method).not.toContain(project);
      expect(reply.raw.toLowerCase()).not.toContain("access-control");
    }

    // The legitimate session still works, over HTTP and over the channel.
    expect((await http(port, { target: "/api/project", headers: [`Cookie: ${cookie}`, `Origin: ${origin}`] })).status).toBe(200);
    const channel = await openChannel(port, [`Origin: ${origin}`, `Cookie: ${cookie}`]);
    expect(channel.status).toBe(101);
    await sleep(100);
    expect(channel.frames[0]).toMatch(/^\{"type":"hello","instance":"[0-9a-f]{16}"\}$/);
    channel.socket.destroy();
    expect(headerOf(await http(port, { target: "/", headers: [`Cookie: ${cookie}`] }), "content-type")).toBe("text/html; charset=utf-8");
    instance.child.kill("SIGTERM");
    expect((await instance.done).code).toBe(0);
  });
});

describe("SC-001: start, open, use and stop Studio for one project [Happy Path]", () => {
  it("opens the browser once after the port accepts, serves the page and the channel with the session, and stops cleanly", async () => {
    const project = await initializedProject();
    const parent = scratch();
    const link = path.join(parent, "link");
    symlinkSync(project, link);
    const base = scratch();
    const record = path.join(base, "opened");
    const before = treeSnapshot(project);
    const port = await freePort();

    const instance = startStudio(link, ["--port", String(port)], { command: "studio-seams", home: home(), env: { RDD_FIXTURE_OPENER_RECORD: record } });
    const address = await instance.address();
    await waitFor(record);
    await sleep(100);

    // The output names the canonical root, the address and how to stop; no credential, no escape sequence.
    expect(address).toBe(`http://127.0.0.1:${port}/`);
    expect(instance.output()).toBe(`Studio is running for the project at "${project}".\nAddress: ${address}\nPress Ctrl-C to stop Studio.\nThe browser was opened.\n`);
    expect(instance.output()).not.toContain("?key=");
    expect(instance.output()).not.toContain("\u001b");

    // The opener was invoked exactly once, after the port accepted connections, with the launch address.
    const calls = readFileSync(record, "utf8").trim().split("\n").map((line) => JSON.parse(line) as { launchAddress: string; accepting: boolean });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.accepting).toBe(true);
    const launch = new URL(calls[0]?.launchAddress ?? "");
    expect(`${launch.origin}/`).toBe(address);
    expect(launch.pathname + launch.search).toMatch(/^\/launch\?key=[A-Za-z0-9_-]{43}$/);

    // The launch address makes the session: a 303 to /, a cookie with the flags, every response hardened.
    const established = await http(port, { target: launch.pathname + launch.search, headers: ["Sec-Fetch-Site: none"] });
    expect(established.status).toBe(303);
    // Story v2/004 (PD-4, PD-10 item 5): the redirect still goes to `/`; its fragment carries the single-use claim ticket, never the launch credential.
    expect(headerOf(established, "location")).toMatch(/^\/#rdd-terminal-claim=[A-Za-z0-9_-]{43}$/);
    expect(headerOf(established, "set-cookie")).toMatch(new RegExp(`^rdd-studio-${port}=[A-Za-z0-9_-]{43}; Path=/; HttpOnly; SameSite=Strict$`));
    const cookie = (headerOf(established, "set-cookie") ?? "").split(";")[0] ?? "";
    for (const target of ["/", "/assets/studio.js", "/assets/studio.css", "/api/project"]) {
      const reply = await http(port, { target, headers: [`Cookie: ${cookie}`, "Sec-Fetch-Site: same-origin"] });
      expect(reply.status, target).toBe(200);
      for (const name of ["content-security-policy", "x-frame-options", "x-content-type-options", "referrer-policy", "cache-control"]) expect(headerOf(reply, name), `${name} ${target}`).toBeDefined();
      expect([...reply.headers.keys()].filter((name) => name.startsWith("access-control-"))).toEqual([]);
    }
    const identity = JSON.parse((await http(port, { target: "/api/project", headers: [`Cookie: ${cookie}`] })).body) as { name: string; root: string; instance: string };
    expect(identity).toMatchObject({ name: path.basename(project), root: project });

    // The channel: hello with the same instance identity; then SIGINT closes it with 4001 and the process stops.
    const channel = await openChannel(port, [`Origin: ${address.slice(0, -1)}`, `Cookie: ${cookie}`]);
    expect(channel.status).toBe(101);
    await sleep(100);
    expect(JSON.parse(channel.frames[0] ?? "{}")).toEqual({ type: "hello", instance: identity.instance });
    const begun = Date.now();
    instance.child.kill("SIGINT");
    expect(await channel.closed).toEqual({ code: 4001, reason: "stopped" });
    const finished = await instance.done;
    expect(Date.now() - begun).toBeLessThan(5000);
    expect(finished).toMatchObject({ code: 0, signal: null, stderr: "" });
    expect(finished.stdout.endsWith("Studio stopped.\n")).toBe(true);
    cleanOutcome(finished);
    expect(await accepts(port)).toBe(false);
    expect(existsSync(path.join(project, LOCK))).toBe(false);
    expect(treeSnapshot(project)).toEqual(before);
    channel.socket.destroy();
    const again = startStudio(project, ["--port", String(port)], { home: home() });
    expect(await again.address()).toBe(address);
    again.child.kill("SIGTERM");
    await again.done;
  });
});

describe("SC-005: interruption at each startup step, a forced ending, and a failure after start [Offline / Cross-Cutting]", () => {
  it("ends every interruption before serving as 130 (or by SIGTERM), a second signal at once, and a failure after start as exit 1, with no non-loopback connection", async () => {
    const block = await loopbackBlock();
    expect(block.steps.length, "the positive control ran").toBeGreaterThan(0);
    // The block is used whenever its positive control holds; a run outside it is only on a platform where it cannot be shown.
    const blocked = block.effective;
    if (process.platform === "darwin") expect(blocked, block.steps.filter((step) => !step.passed).map((step) => step.detail).join("; ")).toBe(true);

    for (const point of ["before-claim", "claimed", "bound", "ready-before-open"] as const) {
      for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
        const project = await initializedProject();
        const port = await freePort();
        const base = scratch();
        const [handshake, record, resource] = ["paused", "opened", "resource"].map((name) => path.join(base, name)) as [string, string, string];
        const before = treeSnapshot(project);
        const instance = startStudio(project, ["--port", String(port)], { command: "studio-paused", home: home(), blocked, env: { RDD_FIXTURE_PAUSE: point, RDD_FIXTURE_HANDSHAKE: handshake, RDD_FIXTURE_OPENER_RECORD: record, RDD_FIXTURE_RESOURCE: resource } });
        await waitFor(handshake);
        instance.child.kill(signal);
        const finished = await instance.done;
        expect(finished.stderr, `${point} ${signal}`).toBe(`rdd: error: Studio was not started: the run was interrupted (${signal})\n`);
        expect(finished).toMatchObject(signal === "SIGTERM" ? { code: null, signal: "SIGTERM" } : { code: 130, signal: null });
        expect(await accepts(port), `${point} ${signal}`).toBe(false);
        expect(existsSync(path.join(project, LOCK))).toBe(false);
        expect(treeSnapshot(project)).toEqual(before);
        expect(existsSync(record), "the opener was not invoked").toBe(false);
      }
    }

    // A client that never answers the close holds the shutdown; a second SIGTERM then ends the process at once.
    const project = await initializedProject();
    const port = await freePort();
    const base = scratch();
    const resource = path.join(base, "resource");
    const serving = path.join(base, "serving");
    const instance = startStudio(project, ["--port", String(port), "--no-open"], { command: "studio-seams", home: home(), blocked, env: { RDD_FIXTURE_RESOURCE: resource, RDD_FIXTURE_SERVING: serving } });
    await waitFor(serving);
    const cookie = await openLaunch(await launchAddressOf(instance));
    const channel = await openChannel(port, [`Origin: http://127.0.0.1:${port}`, `Cookie: ${cookie}`]);
    expect(channel.status).toBe(101);
    channel.socket.pause();
    instance.child.kill("SIGTERM");
    await sleep(300);
    const begun = Date.now();
    instance.child.kill("SIGTERM");
    const forced = await instance.done;
    expect(Date.now() - begun).toBeLessThan(1500);
    expect(forced).toMatchObject({ code: null, signal: "SIGTERM" });
    expect(existsSync(path.join(project, LOCK))).toBe(false);
    expect(await accepts(port)).toBe(false);
    channel.socket.destroy();

    // A failure after start: exit 1, no stack trace, the resource ended, nothing left.
    const failing = await initializedProject();
    const failPort = await freePort();
    const failBase = scratch();
    const [failServing, failResource, release] = ["serving", "resource", "release"].map((name) => path.join(failBase, name)) as [string, string, string];
    const failure = startStudio(failing, ["--port", String(failPort)], { command: "studio-seams", home: home(), blocked, env: { RDD_FIXTURE_SERVING: failServing, RDD_FIXTURE_RESOURCE: failResource, RDD_FIXTURE_FAIL: "ECONNRESET", RDD_FIXTURE_RELEASE: release } });
    await waitFor(failServing);
    writeFileSync(release, "");
    const failed = await failure.done;
    expect(failed).toMatchObject({ code: 1, signal: null });
    expect(failed.stderr).toBe("rdd: error: Studio stopped because of an unexpected server failure (ECONNRESET)\n");
    expect(readFileSync(failResource, "utf8")).toBe("disposed");
    expect(existsSync(path.join(failing, LOCK))).toBe(false);
    expect(await accepts(failPort)).toBe(false);
  });
});

describe("SC-006: refused starts leave nothing behind [Guard]", () => {
  it("refuses a bad port, an uninitialized directory, a read-only project and a held port, with nothing started, created or disturbed", async () => {
    const base = scratch();
    const record = path.join(base, "opened");
    const run = (root: string, args: string[]) => exec(fixturePath, ["--cwd", root, "studio-seams", ...args], { env: cleanEnv({ HOME: home(), RDD_FIXTURE_OPENER_RECORD: record }) });

    // 1. A bad --port or an extra argument is a usage error before anything is touched.
    const project = await initializedProject();
    const before = treeSnapshot(project);
    for (const args of [["--port", "080 "], ["--port=0x50"], ["--port", "1", "extra"]]) {
      const result = await run(project, args);
      expect(result.code, args.join(" ")).toBe(2);
      expect(result.stdout).toBe("");
      expect(result.stderr).toMatch(/^rdd: error: /);
      expect(result.stderr).toContain('--help" for usage.');
      expect(treeSnapshot(project)).toEqual(before);
    }

    // 2. An uninitialized directory.
    const empty = scratch();
    const emptyBefore = treeSnapshot(empty);
    const uninitialized = await run(empty, []);
    expect(uninitialized).toMatchObject({ code: 1, stdout: "", stderr: 'rdd: error: the working directory is not an initialized RDD project. Run "rdd init" to start a new project, or "rdd adopt" to attach an existing one.\n' });
    expect(treeSnapshot(empty)).toEqual(emptyBefore);

    // 3. A read-only project: exclusivity cannot be established.
    if (process.getuid?.() !== 0) {
      const readOnly = await initializedProject();
      const readOnlyBefore = treeSnapshot(readOnly);
      chmodSync(path.join(readOnly, ".rdd"), 0o555);
      try {
        const refused = await run(readOnly, []);
        expect(refused).toMatchObject({ code: 1, stdout: "" });
        expect(refused.stderr).toBe('rdd: error: Studio cannot ensure that it is the only instance for this project: ".rdd/studio.lock" cannot be used (EACCES)\n');
      } finally {
        chmodSync(path.join(readOnly, ".rdd"), 0o755);
      }
      expect(treeSnapshot(readOnly)).toEqual(readOnlyBefore);
    }

    // 4. A held port: the occupant is undisturbed, no other port is used, no state remains.
    const writable = await initializedProject();
    const writableBefore = treeSnapshot(writable);
    const occupant = await occupy();
    const held = await run(writable, ["--port", String(occupant.port)]);
    expect(held).toMatchObject({ code: 1, stdout: "" });
    expect(held.stderr).toBe(`rdd: error: port ${occupant.port} is not available; omit --port to let the system choose a port, or choose another one\n`);
    expect(await occupant.answers()).toBe("occupant\n");
    expect(existsSync(path.join(writable, LOCK))).toBe(false);
    expect(treeSnapshot(writable)).toEqual(writableBefore);
    await occupant.close();
    expect(existsSync(record), "the opener was never invoked").toBe(false);
  });
});
