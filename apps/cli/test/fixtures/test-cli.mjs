// Test-only entry point. It is NOT part of the shipped CLI: it calls the CLI's public runMain
// with commands that exist only so tests can exercise behavior the shipped CLI cannot reach
// (failures, interruption handling, and an init that pauses at an exact step).
import { CommandInterrupted, createAdoptCommand, createInitCommand, createStudioCommand, createUpdateCommand, createValidateCommand, runMain } from "../../dist/index.js";
import { RddFailure, adoptProject, initializeProject, updateProject, validateProject } from "@rdd-toolkit/core";
import { createSystemOpener } from "@rdd-toolkit/studio";
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import net from "node:net";
import { createRequire, syncBuiltinESMExports } from "node:module";
import process from "node:process";
import { URL } from "node:url";
import { clearInterval, setInterval, setTimeout } from "node:timers";

const command = (name, handler, extra = {}) => ({ name, summary: `Fixture ${name}`, description: `Fixture command ${name}.`, handler, ...extra });

/** Resolves when the signal is aborted. */
const aborted = (signal) => new Promise((resolve) => (signal.aborted ? resolve() : signal.addEventListener("abort", () => resolve(), { once: true })));

/** Waits for the abort while keeping the process alive (a pending signal listener alone does not). */
async function waitForAbort(signal) {
  const keepAlive = setInterval(() => undefined, 1000);
  await aborted(signal);
  clearInterval(keepAlive);
}

/** The project filesystem port, pausing at one step until the run is interrupted (`dir:<n>`, `temp:<n>` or `after-manifest-link`). */
async function pausingFileSystem(root, signal) {
  const point = process.env["RDD_FIXTURE_PAUSE"] ?? "";
  const handshake = process.env["RDD_FIXTURE_HANDSHAKE"];
  const { createProjectFileSystem } = await import(new URL("../../../../packages/core/dist/initialization/project-file-system.js", import.meta.url).href);
  const inner = createProjectFileSystem(root);
  let directories = 0;
  let temporaries = 0;
  let listings = 0;
  const pause = async () => {
    if (handshake !== undefined) writeFileSync(handshake, "paused");
    await Promise.race([aborted(signal), new Promise((resolve) => setTimeout(resolve, 30_000))]);
  };
  return {
    ...inner,
    async listNames(path) {
      // `list:<n>` pauses before the n-th listing (validation, Story 006).
      if (point === `list:${++listings}`) await pause();
      return inner.listNames(path);
    },
    async makeDirectory(path) {
      await inner.makeDirectory(path);
      if (point === `dir:${++directories}`) await pause();
    },
    async writeTemporary(bytes) {
      const record = await inner.writeTemporary(bytes);
      if (point === `temp:${++temporaries}`) await pause();
      return record;
    },
    async publish(record, target) {
      await inner.publish(record, target);
      if (point === "after-manifest-link" && target === ".rdd/manifest.json") await pause();
    },
  };
}

/** The init command with the real Core engine, pausing at one step until the run is interrupted. */
async function pausedInit(request) {
  const { runInitialization } = await import(new URL("../../../../packages/core/dist/initialization/engine.js", import.meta.url).href);
  return runInitialization(request, await pausingFileSystem(request.root, request.signal));
}

/** The adopt command with the real Core procedure, pausing at one step until the run is interrupted. */
async function pausedAdopt(request) {
  const { runAdoption } = await import(new URL("../../../../packages/core/dist/initialization/adoption.js", import.meta.url).href);
  return runAdoption(request, await pausingFileSystem(request.root, request.signal));
}

/** The validate command with the real Core engine, pausing before one listing until the run is interrupted. */
async function pausedValidate(request) {
  const { runValidation } = await import(new URL("../../../../packages/core/dist/validation/engine.js", import.meta.url).href);
  return runValidation(request, await pausingFileSystem(request.root, request.signal));
}

/**
 * The update with the real Core engine over a pausing port (Story 007): `lock-written` (the lock's temporary file is written, the
 * lock is not published), `lock-published` (the lock is published, its temporary name is not removed yet), `file:<n>` (after the
 * n-th project file was replaced or created), `before-manifest` (every file is written; the manifest is about to be verified, so
 * the run still observes the signal) and `after-manifest` (the manifest was replaced, the commit point). The lock points hook the one `link` of the port through the live binding of the built-in module.
 */
async function pausedUpdate(request) {
  const point = process.env["RDD_FIXTURE_PAUSE"] ?? "";
  const handshake = process.env["RDD_FIXTURE_HANDSHAKE"];
  const release = process.env["RDD_FIXTURE_RELEASE"];
  const released = async () => {
    // A release file lets the paused run continue without a signal.
    while (release !== undefined && !existsSync(release)) await new Promise((resolve) => setTimeout(resolve, 20));
    if (release === undefined) await new Promise((resolve) => setTimeout(resolve, 30_000));
  };
  const pause = async () => {
    if (handshake !== undefined) writeFileSync(handshake, "paused");
    await Promise.race([aborted(request.signal), released(), new Promise((resolve) => setTimeout(resolve, 30_000))]);
  };
  if (point === "lock-written" || point === "lock-published") {
    const promises = createRequire(import.meta.url)("node:fs/promises");
    const original = promises.link;
    promises.link = async function hooked(existing, created) {
      const isLock = typeof created === "string" && created.endsWith("update.lock");
      if (isLock && point === "lock-written") await pause();
      const result = await original.call(this, existing, created);
      if (isLock && point === "lock-published") await pause();
      return result;
    };
    syncBuiltinESMExports();
  }
  const { createProjectFileSystem } = await import(new URL("../../../../packages/core/dist/initialization/project-file-system.js", import.meta.url).href);
  const { runUpdate } = await import(new URL("../../../../packages/core/dist/update/engine.js", import.meta.url).href);
  const inner = createProjectFileSystem(request.root);
  let files = 0;
  const port = {
    ...inner,
    async digest(target, limit) {
      // The first digest of the manifest is the final verification before its replacement: every file is already written.
      if (target === ".rdd/manifest.json" && point === "before-manifest") await pause();
      return inner.digest(target, limit);
    },
    async replace(record, target) {
      await inner.replace(record, target);
      if (target === ".rdd/manifest.json") {
        if (point === "after-manifest") await pause();
      } else if (point === `file:${++files}`) await pause();
    },
    async publish(record, target) {
      await inner.publish(record, target);
      if (point === `file:${++files}`) await pause();
    },
  };
  return runUpdate(request, port);
}

/**
 * Test seams of Studio's startup (Story v2/002). `RDD_FIXTURE_PAUSE` names the startup step to hold at (`before-claim`, `claimed`,
 * `bound`, `ready-before-open`): the run writes `RDD_FIXTURE_HANDSHAKE`, then waits until it is interrupted or `RDD_FIXTURE_RELEASE`
 * exists. `RDD_FIXTURE_SERVING` is written once the instance serves; `RDD_FIXTURE_RESOURCE` records the disposal of a resource that
 * the test registers with the instance's cleanup point; `RDD_FIXTURE_FAIL` names a code to inject as a server failure once
 * `RDD_FIXTURE_RELEASE` exists.
 *
 * Test seams of the project observation (Story v2/003): `RDD_FIXTURE_OBS_INTERVALS` is a JSON object that lowers the runtime's
 * intervals (`quietMs`, `maxHintMs`, `fullMs`, `flushMs`, `retryMs`); `RDD_FIXTURE_OBS_HOLD` names a file that holds the first
 * scan until it exists. The shipped command passes none of them.
 */
function observationHooks() {
  const intervals = process.env["RDD_FIXTURE_OBS_INTERVALS"];
  const hold = process.env["RDD_FIXTURE_OBS_HOLD"];
  const modeFile = process.env["RDD_FIXTURE_OBS_WATCH_MODE"];
  const errorFile = process.env["RDD_FIXTURE_OBS_WATCH_ERROR"];
  const startsFile = process.env["RDD_FIXTURE_OBS_STARTS"];
  const hooks = {};
  if (intervals !== undefined) hooks.intervals = JSON.parse(intervals);
  if (hold !== undefined) {
    hooks.holdFirstScan = async () => {
      while (!existsSync(hold)) await new Promise((resolve) => setTimeout(resolve, 10));
    };
  }
  if (modeFile !== undefined) {
    // `RDD_FIXTURE_OBS_WATCH_MODE` is a file read at every (re)start of the notification mechanism: `real` (default), `silent`
    // (starts and delivers nothing), `lie` (delivers wrong, unknown, duplicated and outside paths, never the real ones) or
    // `unavailable:CODE` (cannot start). `RDD_FIXTURE_OBS_WATCH_ERROR` is a file whose appearance makes the running mechanism
    // fail with the code it holds. `RDD_FIXTURE_OBS_STARTS` receives one line per start attempt.
    hooks.watch = async (handlers, real) => {
      const mode = existsSync(modeFile) ? readFileSync(modeFile, "utf8").trim() : "real";
      if (startsFile !== undefined) appendFileSync(startsFile, `${Date.now()} ${mode}\n`);
      if (mode.startsWith("unavailable:")) return { status: "unavailable", code: mode.slice("unavailable:".length) };
      const timers = [];
      let started;
      if (mode === "silent") started = { status: "started", close() {} };
      else if (mode === "lie") {
        const lies = ["knowledge/zzz/ghost.md", "outside/elsewhere.md", undefined, "knowledge/ghost-dir", "knowledge/zzz/ghost.md"];
        let turn = 0;
        timers.push(setInterval(() => handlers.onNotification(lies[turn++ % lies.length]), 30));
        started = { status: "started", close() {} };
      } else started = await real();
      if (errorFile !== undefined) {
        timers.push(
          setInterval(() => {
            if (!existsSync(errorFile)) return;
            const code = readFileSync(errorFile, "utf8").trim() || "EINJECTED";
            rmSync(errorFile, { force: true });
            handlers.onError(code);
          }, 20),
        );
      }
      for (const timer of timers) timer.unref();
      return {
        status: "started",
        close() {
          for (const timer of timers) clearInterval(timer);
          if (started.status === "started") started.close();
        },
      };
    };
  }
  return Object.keys(hooks).length === 0 ? undefined : hooks;
}

/**
 * Test seams of the terminals (Story v2/004), never set by the shipped command: `RDD_FIXTURE_TERMINAL_SHELL` is the account's shell for
 * the test (a path); `RDD_FIXTURE_TERMINAL_FACILITY` is `unavailable:<reason>` (platform, missing, not-permitted, failed) to make the native
 * component unavailable; `RDD_FIXTURE_TERMINAL_PROCESSES` is `unreliable` to make every process listing fail (so that idleness cannot be
 * determined); `RDD_FIXTURE_TERMINAL_TUNING` is a JSON object that lowers bounds (the session limit, the scrollback, the grace period...).
 */
function terminalHooks() {
  const shell = process.env["RDD_FIXTURE_TERMINAL_SHELL"];
  const facility = process.env["RDD_FIXTURE_TERMINAL_FACILITY"];
  const processes = process.env["RDD_FIXTURE_TERMINAL_PROCESSES"];
  const tuning = process.env["RDD_FIXTURE_TERMINAL_TUNING"];
  const hooks = {};
  if (shell !== undefined) hooks.shell = { accountShell: () => shell };
  if (facility?.startsWith("unavailable:")) hooks.facility = () => ({ available: false, reason: facility.slice("unavailable:".length) });
  if (processes === "unreliable") hooks.processes = { list: () => Promise.resolve({ kind: "unknown" }), listSync: () => ({ kind: "unknown" }) };
  // `unreliable-once`: only the first listing fails (the idleness check of the first close), so that a confirmed close can then succeed.
  if (processes === "unreliable-once") hooks.failFirstListings = 1;
  // `RDD_FIXTURE_TERMINAL_CLOCK` is a file holding a number of milliseconds the terminal's clock runs ahead (the expiry of a claim ticket).
  const clock = process.env["RDD_FIXTURE_TERMINAL_CLOCK"];
  if (clock !== undefined) {
    hooks.clock = {
      now: () => Date.now() + (existsSync(clock) ? Number(readFileSync(clock, "utf8")) || 0 : 0),
      sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    };
  }
  if (tuning !== undefined) hooks.tuning = JSON.parse(tuning);
  return Object.keys(hooks).length === 0 ? undefined : hooks;
}

/**
 * Test seams of the documents (Story v2/005), never set by the shipped command: `RDD_FIXTURE_DOCUMENTS` is a JSON object with optional keys. `hold`:
 * `{ point, nth?, dir }` makes Core's hold point `point` (its `nth` occurrence, default 1) write `<dir>/held-<point>` and BLOCK the process (synchronously, as a
 * process stopped in the middle of an operation is) until the file `<dir>/release-<point>` exists, so a test can change the filesystem or kill the process exactly
 * there; `fail`: `{ step, code, nth?, times? }` makes Core's step fail with the code; `tuning`: lowers the document bounds.
 */
function documentHooks() {
  const raw = process.env["RDD_FIXTURE_DOCUMENTS"];
  if (raw === undefined) return undefined;
  const spec = JSON.parse(raw);
  const counters = new Map();
  const sleeper = new Int32Array(new SharedArrayBuffer(4));
  const core = {};
  if (spec.hold !== undefined) {
    const { point, dir } = spec.hold;
    const nth = spec.hold.nth ?? 1;
    core.point = (reached) => {
      if (reached !== point) return;
      // `arm: true`: the hold applies only while the file `<dir>/arm-<point>` exists (the test arms it right before the step it wants to hold).
      if (spec.hold.arm === true && !existsSync(`${dir}/arm-${point}`)) return;
      const count = (counters.get(`hold:${point}`) ?? 0) + 1;
      counters.set(`hold:${point}`, count);
      if (count !== nth) return;
      writeFileSync(`${dir}/held-${point}`, "held");
      const release = `${dir}/release-${point}`;
      const end = Date.now() + 60_000;
      while (!existsSync(release) && Date.now() < end) Atomics.wait(sleeper, 0, 0, 5);
    };
  }
  if (spec.fail !== undefined) {
    // One failure spec or a list of them; each counts its own step's occurrences.
    const specs = Array.isArray(spec.fail) ? spec.fail : [spec.fail];
    core.fail = (reached) => {
      for (const [index, entry] of specs.entries()) {
        if (entry.step !== reached) continue;
        const count = (counters.get(`fail:${index}`) ?? 0) + 1;
        counters.set(`fail:${index}`, count);
        const nth = entry.nth ?? 1;
        const times = entry.times ?? 1;
        if (count >= nth && count < nth + times) return entry.code;
      }
      return undefined;
    };
  }
  // `archiveHold: { point, dir }` (Story v2/011): while `<dir>/arm-<point>` exists, a save waits at the archive's `point` until `<dir>/release-<point>` exists.
  let archive;
  if (spec.archiveHold !== undefined) {
    const { point, dir } = spec.archiveHold;
    archive = async (reached) => {
      if (reached !== point || !existsSync(`${dir}/arm-${point}`)) return;
      writeFileSync(`${dir}/held-${point}`, "held");
      const end = Date.now() + 60_000;
      while (!existsSync(`${dir}/release-${point}`) && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 5));
    };
  }
  return { core, ...(archive === undefined ? {} : { archive }), ...(spec.tuning === undefined ? {} : { tuning: spec.tuning }) };
}

/**
 * Test seams of image attachments (Story v2.1/011), never set by the shipped command: `RDD_FIXTURE_ATTACHMENTS` is a JSON object with optional keys.
 * `root`: the temporary directory in which the private tree is made (a test supplies its own, so that nothing is left in the real one); `tuning`:
 * lower bounds (`imageBytes`, `imagesPerTerminal`, ...); `fail`: the steps (`root`, `mkdir`, `lock`, `write`, `remove`) that fail.
 */
function attachmentHooks() {
  const raw = process.env["RDD_FIXTURE_ATTACHMENTS"];
  if (raw === undefined) return undefined;
  const spec = JSON.parse(raw);
  const failing = new Set(spec.fail ?? []);
  return {
    ...(spec.root === undefined ? {} : { root: spec.root }),
    ...(spec.tuning === undefined ? {} : { tuning: spec.tuning }),
    ...(failing.size === 0 ? {} : { fail: (step) => failing.has(step) }),
  };
}

function studioHooks() {
  const point = process.env["RDD_FIXTURE_PAUSE"];
  const handshake = process.env["RDD_FIXTURE_HANDSHAKE"];
  const release = process.env["RDD_FIXTURE_RELEASE"];
  const serving = process.env["RDD_FIXTURE_SERVING"];
  const resource = process.env["RDD_FIXTURE_RESOURCE"];
  const failure = process.env["RDD_FIXTURE_FAIL"];
  const released = async (signal) => {
    while (!signal.aborted && (release === undefined || !existsSync(release))) await new Promise((resolve) => setTimeout(resolve, 10));
  };
  const heartbeat = process.env["RDD_FIXTURE_HEARTBEAT_MS"];
  const documents = documentHooks();
  const attachments = attachmentHooks();
  return {
    observation: observationHooks(),
    ...(attachments === undefined ? {} : { attachments }),
    terminal: terminalHooks(),
    ...(documents === undefined ? {} : { documents }),
    ...(heartbeat === undefined ? {} : { tuning: { heartbeatMs: Number(heartbeat) } }),
    async pause(step, signal) {
      if (step !== point) return;
      if (handshake !== undefined) writeFileSync(handshake, "paused");
      // The safety timer never keeps the process alive once the step is released.
      await Promise.race([released(signal), new Promise((resolve) => setTimeout(resolve, 60_000).unref())]);
    },
    serving(instance) {
      if (resource !== undefined) instance.own("fixture-resource", () => writeFileSync(resource, "disposed"));
      const childFile = process.env["RDD_FIXTURE_CHILD"];
      if (childFile !== undefined) {
        // A child process the instance owns; an ending that can clean up ends it, a killed instance leaves it.
        const child = spawn("sleep", ["300"], { stdio: "ignore", detached: true });
        child.unref();
        writeFileSync(childFile, String(child.pid));
        instance.own("fixture-child", () => void child.kill("SIGTERM"));
      }
      if (serving !== undefined) writeFileSync(serving, String(process.pid));
      if (failure !== undefined) {
        void (async () => {
          while (release === undefined || !existsSync(release)) await new Promise((resolve) => setTimeout(resolve, 10));
          instance.fail(Object.assign(new Error("fixture server failure"), { code: failure }));
        })();
      }
    },
  };
}

/**
 * The opener of the fixture's Studio commands: it never opens a real browser. `RDD_FIXTURE_OPENER_RECORD` receives one line per call
 * (the launch address and whether the port accepted a connection at that moment); `RDD_FIXTURE_OPENER` is `ok` (default), `fail`,
 * `hang`, or `system:<executable>` (the real opener's own logic, with a test executable standing in for /usr/bin/open; its limit
 * in milliseconds is `RDD_FIXTURE_OPENER_LIMIT`).
 */
function studioOpener() {
  const mode = process.env["RDD_FIXTURE_OPENER"] ?? "ok";
  const record = process.env["RDD_FIXTURE_OPENER_RECORD"];
  const system = mode.startsWith("system:") ? createSystemOpener({ executable: mode.slice("system:".length), platform: "darwin", timeoutMs: Number(process.env["RDD_FIXTURE_OPENER_LIMIT"] ?? "10000") }) : undefined;
  const opener = async (launchAddress) => {
    const accepting = await new Promise((resolve) => {
      const socket = net.connect({ host: "127.0.0.1", port: Number(new URL(launchAddress).port) });
      socket.once("connect", () => (socket.destroy(), resolve(true)));
      socket.once("error", () => resolve(false));
    });
    if (record !== undefined) appendFileSync(record, `${JSON.stringify({ launchAddress, accepting })}\n`);
    if (system !== undefined) return system(launchAddress);
    if (mode === "fail") return { ok: false, reason: "fixture opener failed" };
    if (mode === "hang") return new Promise(() => undefined);
    return { ok: true };
  };
  return system === undefined ? opener : Object.assign(opener, { end: () => system.end(), kill: () => system.kill() });
}

const commands = [
  command("ok", (context) => {
    context.stdout.write(`cwd=${context.cwd}\n`);
  }),
  command("wait", (context) => {
    context.stdout.write("ready\n");
    setInterval(() => undefined, 1000);
    return new Promise(() => undefined);
  }),
  command("big", (context) => {
    const line = `${"x".repeat(1023)}\n`;
    for (let i = 0; i < 1100; i++) context.stdout.write(line);
  }),
  command("fail-usage", () => {
    throw new RddFailure("usage", "fixture usage failure");
  }),
  command("fail-operational", () => {
    throw new RddFailure("operational", "fixture operational failure");
  }),
  command("fail-internal", () => {
    throw new Error("fixture internal failure");
  }),
  // Commands that handle interruption.
  command(
    "coop-stop",
    async (context) => {
      context.stdout.write("ready\n");
      await waitForAbort(context.signal);
      throw new CommandInterrupted("stopped by the signal");
    },
    { handlesInterruption: true },
  ),
  command(
    "coop-finish",
    async (context) => {
      context.stdout.write("ready\n");
      await waitForAbort(context.signal);
      context.stdout.write("done\n");
    },
    { handlesInterruption: true },
  ),
  command(
    "coop-slow",
    async (context) => {
      context.stdout.write("ready\n");
      await waitForAbort(context.signal);
      context.stdout.write("cleaning\n");
      setInterval(() => undefined, 1000);
      await new Promise(() => undefined);
    },
    { handlesInterruption: true },
  ),
  // A command that relays signals: it records each one, never ends on its own, and ends when released.
  command(
    "relay",
    async (context) => {
      const received = [];
      context.onSignal((signal) => {
        received.push(signal);
        context.stdout.write(`got:${signal}\n`);
      });
      context.stdout.write("ready\n");
      const release = process.env["RDD_FIXTURE_RELEASE"];
      const keepAlive = setInterval(() => undefined, 1000);
      while (release === undefined || !existsSync(release)) await new Promise((resolve) => setTimeout(resolve, 20));
      clearInterval(keepAlive);
      const first = received[0];
      if (first !== undefined && process.env["RDD_FIXTURE_RELAY_OUTCOME"] !== "finish") throw new CommandInterrupted("relayed interruption", first);
    },
    { relaysSignals: true },
  ),
  // Foreground-service commands (Story v2/002, PD-6): SIGHUP is routed, the second signal runs the registered listeners, a closed output stream is tolerated.
  command(
    "fg-wait",
    async (context) => {
      const mark = process.env["RDD_FIXTURE_MARK"];
      context.onForcedEnding(() => {
        if (mark !== undefined) writeFileSync(mark, "forced-ending");
      });
      context.stdout.write("ready\n");
      await waitForAbort(context.signal);
      context.stdout.write(`reason=${String(context.signal.reason)}\n`);
      if (process.env["RDD_FIXTURE_SLOW"] === "1") {
        context.stdout.write("cleaning\n");
        setInterval(() => undefined, 1000);
        await new Promise(() => undefined);
      }
    },
    { handlesInterruption: true, foregroundService: true },
  ),
  command(
    "fg-removed-listener",
    async (context) => {
      const mark = process.env["RDD_FIXTURE_MARK"];
      const remove = context.onForcedEnding(() => {
        if (mark !== undefined) writeFileSync(mark, "forced-ending");
      });
      remove();
      context.stdout.write("ready\n");
      await waitForAbort(context.signal);
      context.stdout.write("cleaning\n");
      setInterval(() => undefined, 1000);
      await new Promise(() => undefined);
    },
    { handlesInterruption: true, foregroundService: true },
  ),
  command(
    "fg-output",
    async (context) => {
      const release = process.env["RDD_FIXTURE_RELEASE"];
      context.stdout.write("ready\n");
      while (release === undefined || !existsSync(release)) await new Promise((resolve) => setTimeout(resolve, 20));
      const line = `${"x".repeat(1023)}\n`;
      for (let i = 0; i < 1100; i++) {
        context.stdout.write(line);
        context.stderr.write(line);
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
      const mark = process.env["RDD_FIXTURE_MARK"];
      if (mark !== undefined) writeFileSync(mark, "finished");
    },
    { handlesInterruption: true, foregroundService: true },
  ),
  command("coop-ready", (context) => {
    context.stdout.write(`aborted=${context.signal.aborted}\n`);
  }),
  { ...createStudioCommand({ hooks: studioHooks(), opener: studioOpener() }), name: "studio-paused" },
  { ...createStudioCommand({ hooks: studioHooks(), opener: studioOpener() }), name: "studio-seams" },
  { ...createInitCommand({ initialize: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? initializeProject(request) : pausedInit(request)) }), name: "init-paused" },
  { ...createAdoptCommand({ adopt: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? adoptProject(request) : pausedAdopt(request)) }), name: "adopt-paused" },
  { ...createValidateCommand({ validate: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? validateProject(request) : pausedValidate(request)) }), name: "validate-paused" },
  { ...createUpdateCommand({ update: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? updateProject(request) : pausedUpdate(request)) }), name: "update-paused" },
];

// Deleted-cwd mode: remove the (empty) working directory before the CLI starts.
if (process.env["RDD_FIXTURE_DELETE_CWD"] === "1") rmdirSync(process.cwd());

await runMain({ commands });
