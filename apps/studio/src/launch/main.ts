import { lstatSync, realpathSync } from "node:fs";
import { connect } from "node:net";
import os from "node:os";
import path from "node:path";
import { readProjectManifest } from "@rdd-toolkit/core";
import { readHolder } from "../server/claim.js";
import { locations } from "../server/launcher/locations.js";
import { nodeState } from "../server/launcher/node-path.js";
import type { RealPath } from "../server/launcher/node-path.js";
import { ROOT_KEY, readLauncherRecord, rootKey } from "../server/launcher/record.js";
import { channelAddress, channelFolder } from "../server/launcher/reentry.js";
import { createSystemOpener } from "../server/opener.js";
import type { StudioHooks } from "../server/types.js";
import { showFailure } from "./dialog.js";
import { serve, startHost } from "./host.js";
import type { HostHandle, StartHost } from "./host.js";
import { failureText } from "./messages.js";
import type { FailureClass, FailureFacts } from "./messages.js";

// Story v2.2/005, plan PD-1, PD-2, PD-11 (FR-014 to FR-016, FR-020, FR-024): what a launcher starts. It reads the project's record, finds the project, enters the running Studio or starts
// one, opens the browser at a fresh single-use address, and ends. It signals only a process it started itself. It is not a command of `rdd`.

/** How long Studio is given to answer, from the start of the launch. */
export const READY_MS = 15_000;
/** How long one request on the channel may take. */
const ASK_MS = 2_000;
const PAUSE_MS = 200;
/** A new host is started at most this often. */
const START_MS = 2_000;
const ADDRESS = /^http:\/\/127\.0\.0\.1:[1-9][0-9]{0,4}\/launch\?key=[A-Za-z0-9_-]{43}$/;

export interface LaunchPorts {
  readonly platform: NodeJS.Platform;
  readonly environment: NodeJS.ProcessEnv;
  readonly uid: number;
  /** The per-user records. */
  readonly records: string;
  /** The temporary directory, where the channel is. */
  readonly temporary: string;
  /** The Node.js and the entry that a host is started with. */
  readonly node: string;
  readonly entry: string;
  /** Follows links, to tell whether the record's Node.js is still the one it stands for. */
  readonly realPath?: RealPath;
  readonly start: StartHost;
  /** Opens the browser at the address; whether the system accepted. */
  readonly open: (address: string) => Promise<boolean>;
  readonly show: (text: string) => Promise<void>;
  readonly now: () => number;
  readonly sleep: (ms: number) => Promise<void>;
}

type Reply = { v?: unknown; ok?: unknown; address?: unknown; reason?: unknown } | null;

export type Answer = { readonly kind: "address"; readonly address: string } | { readonly kind: "refused"; readonly reason: string } | { readonly kind: "none" } | { readonly kind: "silent" };

/**
 * Asks the channel of `root` for a way in. Nothing is asked, and nothing that answers is believed, unless the folder and the socket are this user's alone: on a shared temporary
 * directory another user could otherwise answer in Studio's place.
 */
export function ask(temporary: string, uid: number, root: string, timeoutMs: number): Promise<Answer> {
  const none: Answer = { kind: "none" };
  let address: string;
  try {
    const folder = channelFolder(realpathSync(temporary), uid);
    address = channelAddress(folder, root);
    const directory = lstatSync(folder);
    if (!directory.isDirectory() || directory.uid !== uid || (directory.mode & 0o077) !== 0) return Promise.resolve(none);
    const socket = lstatSync(address);
    if (!socket.isSocket() || socket.uid !== uid) return Promise.resolve(none);
  } catch {
    return Promise.resolve(none);
  }
  return new Promise((resolve) => {
    let connected = false;
    let text = "";
    const socket = connect(address);
    const settle = (answer: Answer): void => {
      clearTimeout(limit);
      socket.destroy();
      resolve(answer);
    };
    const limit = setTimeout(() => settle(connected ? { kind: "silent" } : none), timeoutMs);
    socket.setEncoding("utf8");
    socket.on("connect", () => {
      connected = true;
      socket.write(`${JSON.stringify({ v: 1, op: "enter", root })}\n`);
    });
    socket.on("data", (chunk: string) => {
      text += chunk;
      if (text.length > 1024) settle(none);
    });
    socket.on("error", () => settle(none));
    socket.on("end", () => {
      let reply = null as Reply;
      try {
        reply = JSON.parse(text) as Reply;
      } catch {
        // Closed without an answer
      }
      if (reply?.v === 1 && reply.ok === true && typeof reply.address === "string" && ADDRESS.test(reply.address)) return settle({ kind: "address", address: reply.address });
      if (reply?.v === 1 && reply.ok === false && typeof reply.reason === "string") return settle({ kind: "refused", reason: reply.reason });
      settle(none);
    });
  });
}

async function initialized(root: string): Promise<boolean> {
  try {
    return (await readProjectManifest(root)).status === "valid";
  } catch {
    return false;
  }
}

/** What is wrong with the project the record names, if anything. The launch never looks elsewhere for it. */
async function projectFailure(root: string): Promise<FailureClass | undefined> {
  try {
    if (realpathSync(root) !== root) return "project-moved";
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT" ? "project-moved" : "project-missing";
  }
  try {
    if (!lstatSync(root).isDirectory()) return "project-missing";
  } catch {
    return "project-missing";
  }
  return (await initialized(root)) ? undefined : "not-initialized";
}

/** Opens the project of the record `key`. 0 when the browser was opened at its Studio; 1 after the user was told why not. */
export async function launch(key: string, ports: LaunchPorts): Promise<number> {
  const fail = async (failure: FailureClass, facts: FailureFacts = {}): Promise<number> => {
    await ports.show(failureText(failure, facts));
    return 1;
  };
  const read = readLauncherRecord(ports.records, key, ports.uid);
  if (read.status === "unsupported") return fail("outdated");
  if (read.status !== "record" || rootKey(read.record.root) !== key) return fail("record-missing");
  const { root, path: searchPath } = read.record;
  const project = path.basename(root) || undefined;
  // never a silent switch to another major version or installation (PD-17)
  if (nodeState(read.record, ports.realPath) === "changed") return fail("outdated", { project });
  const wrong = await projectFailure(root);
  if (wrong !== undefined) return fail(wrong, { project });
  if (ports.platform === "linux" && (ports.environment["DISPLAY"] ?? "") === "" && (ports.environment["WAYLAND_DISPLAY"] ?? "") === "") return fail("no-graphical-session", { project });

  const deadline = ports.now() + READY_MS;
  let host: HostHandle | undefined;
  let started = Number.NEGATIVE_INFINITY;
  let held = false;
  let holder: number | undefined;
  let readyAt: number | undefined;
  const end = async (failure: FailureClass, facts: FailureFacts): Promise<number> => {
    // a Studio that this very launch started and that no page reaches is ended by it: without a terminal nobody could stop it
    host?.end();
    host?.release();
    return fail(failure, facts);
  };
  for (;;) {
    const answer = await ask(ports.temporary, ports.uid, root, Math.max(1, Math.min(ASK_MS, deadline - ports.now())));
    if (answer.kind === "address") {
      if (!(await ports.open(answer.address))) return end("browser-open-failed", { project });
      host?.release();
      return 0;
    }
    if (answer.kind === "refused" && answer.reason !== "busy" && answer.reason !== "stopping") return end("reentry-unavailable", { project, reason: answer.reason });
    if (answer.kind === "silent") held = true;
    if (answer.kind === "none") {
      const said = host?.report();
      if (said?.s === "failed" && said.class !== "already-running" && said.class !== "ended") return end("studio-failed", { project, reason: said.class });
      if (said?.s === "failed" && said.class === "already-running") {
        held = true;
        holder = said.pid;
      }
      if (said?.s === "ready") {
        // it serves, but has no way in
        readyAt ??= ports.now();
        if (ports.now() - readyAt >= START_MS) return end("reentry-unavailable", { project, reason: "no channel" });
      } else if ((host === undefined || host.ended()) && ports.now() - started >= START_MS) {
        host?.release();
        started = ports.now();
        host = ports.start(ports.node, ports.entry, root, { ...ports.environment, PATH: searchPath });
      }
    }
    if (ports.now() >= deadline) {
      return held ? end("unresponsive-holder", { project, pid: holder ?? readHolder(root).pid }) : end("not-ready", { project });
    }
    await ports.sleep(PAUSE_MS);
  }
}

export interface Overrides extends Partial<LaunchPorts> {
  readonly entry: string;
  /** Test seams of a host this process serves. */
  readonly hooks?: StudioHooks | undefined;
}

/** The ports of the machine. A test replaces single ones; the shipped entry replaces none. */
function systemPorts(overrides: Overrides): LaunchPorts {
  const platform = overrides.platform ?? process.platform;
  const environment = overrides.environment ?? process.env;
  const at = locations({ platform, environment });
  return {
    platform,
    environment,
    uid: process.getuid?.() ?? -1,
    records: at.records,
    temporary: os.tmpdir(),
    node: process.execPath,
    start: startHost,
    open: async (address) => (await createSystemOpener({ platform, environment })(address)).ok,
    show: (text) => showFailure(text, { platform, log: at.log }),
    now: () => Date.now(),
    sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    ...overrides,
  };
}

const serveHere = (root: string, hooks: StudioHooks | undefined): Promise<number> =>
  serve(root, {
    hooks,
    say: (line) => {
      // the launch may be gone: a line that cannot be written is dropped
      process.stdout.on("error", () => undefined);
      process.stdout.end(line);
    },
    signals: (listener) => {
      const names = ["SIGINT", "SIGTERM", "SIGHUP"] as const;
      const listeners = names.map((name) => ({ name, run: () => listener(name) }));
      for (const item of listeners) process.on(item.name, item.run);
      return () => {
        for (const item of listeners) process.off(item.name, item.run);
      };
    },
    die: (name) => {
      process.removeAllListeners(name);
      process.kill(process.pid, name);
    },
  });

/** `launch <key>` or `serve <root>`; anything else does nothing. The exit status. */
export async function run(args: readonly string[], overrides: Overrides): Promise<number> {
  const [mode, value] = args;
  if (args.length === 2 && mode === "launch" && value !== undefined && ROOT_KEY.test(value)) return launch(value, systemPorts(overrides));
  if (args.length === 2 && mode === "serve" && value !== undefined && path.isAbsolute(value)) return serveHere(value, overrides.hooks);
  return 2;
}
