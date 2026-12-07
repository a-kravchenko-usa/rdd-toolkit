import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import net from "node:net";

/** One step of the positive control that shows an OS- or container-level network block is effective (FR-016, S-1). */
export interface ControlStep {
  readonly name: string;
  readonly passed: boolean;
  readonly detail: string;
}

export interface IsolationOutcome {
  readonly mechanism: "sandbox-exec" | "container" | "test-stand-in" | "none";
  /** True only when every step of the positive control holds. */
  readonly effective: boolean;
  readonly steps: readonly ControlStep[];
  /** Why isolation could not be established, when it could not. */
  readonly reason?: string;
}

/** The pure decision: the block is effective only when every step passed (and there is at least one). */
export function evaluateIsolation(mechanism: IsolationOutcome["mechanism"], steps: readonly ControlStep[]): IsolationOutcome {
  const failed = steps.filter((step) => !step.passed);
  return { mechanism, effective: steps.length > 0 && failed.length === 0, steps, ...(failed.length > 0 ? { reason: `the positive control failed: ${failed.map((step) => step.name).join(", ")}` } : steps.length === 0 ? { reason: "no positive control ran" } : {}) };
}

/** The sandbox profile: everything is allowed except network access. */
export const SANDBOX_PROFILE = "(version 1)(allow default)(deny network*)";

const CONNECT_PROBE = `
const net = require("node:net");
const socket = net.connect({ host: "127.0.0.1", port: Number(process.argv[1]) });
socket.on("connect", () => { console.log("connected"); socket.destroy(); });
socket.on("error", (error) => { console.log("error " + error.code); });
setTimeout(() => { console.log("timeout"); process.exit(0); }, 4000).unref();
`;
const DNS_PROBE = `
require("node:dns").lookup("example.test", (error) => { console.log(error ? "failed " + error.code : "resolved"); });
setTimeout(() => { console.log("timeout"); process.exit(0); }, 4000).unref();
`;

/**
 * The macOS control (plan §4.11): a TCP listener on loopback outside the sandbox; a connection from
 * outside succeeds (the control of the control); a connection from inside the sandbox fails with a
 * permission error, not a refusal or a timeout; a name lookup inside fails. Only then is the block
 * recorded as effective.
 */
export async function macosSandboxControl(): Promise<IsolationOutcome> {
  if (process.platform !== "darwin") return { mechanism: "sandbox-exec", effective: false, steps: [], reason: "sandbox-exec exists only on macOS" };
  const available = spawnSync("sandbox-exec", ["-p", SANDBOX_PROFILE, "/usr/bin/true"], { encoding: "utf8" });
  if (available.error !== undefined || available.status !== 0) return { mechanism: "sandbox-exec", effective: false, steps: [], reason: "sandbox-exec is unavailable or cannot apply the profile" };
  const server = net.createServer((socket) => socket.end());
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as net.AddressInfo).port;
  const steps: ControlStep[] = [{ name: "listener", passed: true, detail: "a TCP listener runs on loopback outside the sandbox" }];
  try {
    const outside = await new Promise<string>((resolve) => {
      const socket = net.connect({ host: "127.0.0.1", port });
      socket.on("connect", () => {
        socket.destroy();
        resolve("connected");
      });
      socket.on("error", (error: NodeJS.ErrnoException) => resolve(`error ${error.code ?? ""}`));
    });
    steps.push({ name: "outside-connects", passed: outside === "connected", detail: `a connection from outside the sandbox: ${outside}` });
    const inside = spawnSync("sandbox-exec", ["-p", SANDBOX_PROFILE, process.execPath, "-e", CONNECT_PROBE, String(port)], { encoding: "utf8", timeout: 20_000 }).stdout.trim();
    steps.push({ name: "inside-denied", passed: /^error (EPERM|EACCES)$/.test(inside), detail: `a connection from inside the sandbox: ${inside}` });
    const lookup = spawnSync("sandbox-exec", ["-p", SANDBOX_PROFILE, process.execPath, "-e", DNS_PROBE], { encoding: "utf8", timeout: 20_000 }).stdout.trim();
    steps.push({ name: "lookup-fails", passed: lookup.startsWith("failed "), detail: `a name lookup from inside the sandbox: ${lookup}` });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  return evaluateIsolation("sandbox-exec", steps);
}

/**
 * The container control (run inside a container started with no network): no interface other than
 * loopback, and a connection to a non-loopback address fails. Used by the Linux verification run.
 */
export async function containerControl(): Promise<IsolationOutcome> {
  const steps: ControlStep[] = [];
  let interfaces: string[];
  try {
    interfaces = readFileSync("/proc/net/dev", "utf8").split("\n").slice(2).map((line) => line.split(":")[0]?.trim() ?? "").filter((name) => name !== "");
  } catch {
    return { mechanism: "container", effective: false, steps, reason: "/proc/net/dev cannot be read" };
  }
  steps.push({ name: "only-loopback", passed: interfaces.length > 0 && interfaces.every((name) => name === "lo"), detail: `interfaces: ${interfaces.join(", ")}` });
  const outcome = await new Promise<string>((resolve) => {
    const socket = net.connect({ host: "192.0.2.1", port: 80 });
    socket.setTimeout(3000, () => {
      socket.destroy();
      resolve("timeout");
    });
    socket.on("connect", () => {
      socket.destroy();
      resolve("connected");
    });
    socket.on("error", (error: NodeJS.ErrnoException) => resolve(`error ${error.code ?? ""}`));
  });
  steps.push({ name: "non-loopback-fails", passed: outcome !== "connected", detail: `a connection to a non-loopback address: ${outcome}` });
  return evaluateIsolation("container", steps);
}
