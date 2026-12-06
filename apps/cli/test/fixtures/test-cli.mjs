// Test-only entry point. It is NOT part of the shipped CLI: it calls the CLI's public runMain
// with commands that exist only so tests can exercise behavior the shipped CLI cannot reach
// (failures, interruption handling, and an init that pauses at an exact step).
import { CommandInterrupted, createInitCommand, runMain } from "../../dist/index.js";
import { RddFailure, initializeProject } from "@rdd-toolkit/core";
import { existsSync, rmdirSync, writeFileSync } from "node:fs";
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

/** The init command with the real Core engine, pausing at one step until the run is interrupted. */
async function pausedInit(request) {
  const point = process.env["RDD_FIXTURE_PAUSE"] ?? "";
  const handshake = process.env["RDD_FIXTURE_HANDSHAKE"];
  const { runInitialization } = await import(new URL("../../../../packages/core/dist/initialization/engine.js", import.meta.url).href);
  const { createProjectFileSystem } = await import(new URL("../../../../packages/core/dist/initialization/project-file-system.js", import.meta.url).href);
  const inner = createProjectFileSystem(request.root);
  let directories = 0;
  let temporaries = 0;
  const pause = async () => {
    if (handshake !== undefined) writeFileSync(handshake, "paused");
    await Promise.race([aborted(request.signal), new Promise((resolve) => setTimeout(resolve, 30_000))]);
  };
  const fileSystem = {
    ...inner,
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
  return runInitialization(request, fileSystem);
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
];

// Deleted-cwd mode: remove the (empty) working directory before the CLI starts.
if (process.env["RDD_FIXTURE_DELETE_CWD"] === "1") rmdirSync(process.cwd());

await runMain({ commands });
