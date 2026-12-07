// Test-only entry point. It is NOT part of the shipped CLI: it calls the CLI's public runMain
// with commands that exist only so tests can exercise behavior the shipped CLI cannot reach
// (failures, interruption handling, and an init that pauses at an exact step).
import { CommandInterrupted, createAdoptCommand, createInitCommand, createUpdateCommand, createValidateCommand, runMain } from "../../dist/index.js";
import { RddFailure, adoptProject, initializeProject, updateProject, validateProject } from "@rdd-toolkit/core";
import { existsSync, rmdirSync, writeFileSync } from "node:fs";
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
  command("coop-ready", (context) => {
    context.stdout.write(`aborted=${context.signal.aborted}\n`);
  }),
  { ...createInitCommand({ initialize: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? initializeProject(request) : pausedInit(request)) }), name: "init-paused" },
  { ...createAdoptCommand({ adopt: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? adoptProject(request) : pausedAdopt(request)) }), name: "adopt-paused" },
  { ...createValidateCommand({ validate: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? validateProject(request) : pausedValidate(request)) }), name: "validate-paused" },
  { ...createUpdateCommand({ update: (request) => (process.env["RDD_FIXTURE_PAUSE"] === undefined ? updateProject(request) : pausedUpdate(request)) }), name: "update-paused" },
];

// Deleted-cwd mode: remove the (empty) working directory before the CLI starts.
if (process.env["RDD_FIXTURE_DELETE_CWD"] === "1") rmdirSync(process.cwd());

await runMain({ commands });
