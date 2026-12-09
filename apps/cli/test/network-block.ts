import { spawnSync } from "node:child_process";
import net from "node:net";

// The loopback-permitting network block (Story v2/002, C-4, AC-040): every connection to a non-loopback
// address is blocked by the operating system, and loopback is permitted, which Studio and its tests need.
// It is the macOS `sandbox-exec` profile of Story v1/008's checks, adapted so that it does not block loopback,
// and it counts only once its positive control holds: a block that was not shown effective is never claimed.

// The profile that first came to mind, `(allow network* (remote ip "localhost:*"))(allow network* (local ip "localhost:*"))`, does NOT block:
// an unbound outbound socket's local address matches "localhost:*", so a connection to any address is still attempted. The positive control
// caught it; allowing outbound only to loopback, and binding and accepting only on loopback, does block.
export const LOOPBACK_PROFILE = '(version 1)(allow default)(deny network*)(allow network-outbound (remote ip "localhost:*"))(allow network-inbound (local ip "localhost:*"))(allow network-bind (local ip "localhost:*"))';

export interface ControlStep {
  name: string;
  passed: boolean;
  detail: string;
}

export interface LoopbackBlock {
  /** True only when every step of the positive control holds. */
  effective: boolean;
  steps: ControlStep[];
  /** Wraps a command so that it runs inside the block. */
  wrap(command: string, args: string[]): [string, string[]];
}

const CONNECT = `
const net = require("node:net");
const [host, port] = [process.argv[1], Number(process.argv[2])];
const socket = net.connect({ host, port });
socket.on("connect", () => { console.log("connected"); socket.destroy(); });
socket.on("error", (error) => { console.log("error " + error.code); });
setTimeout(() => { console.log("timeout"); process.exit(0); }, 4000).unref();
`;
const LISTEN_AND_CONNECT = `
const net = require("node:net");
const server = net.createServer((socket) => socket.end("hi"));
server.on("error", (error) => { console.log("error " + error.code); process.exit(0); });
server.listen({ host: "127.0.0.1", port: 0 }, () => {
  const socket = net.connect({ host: "127.0.0.1", port: server.address().port });
  socket.on("data", () => undefined);
  socket.on("connect", () => { console.log("connected"); });
  socket.on("close", () => server.close());
  socket.on("error", (error) => { console.log("error " + error.code); server.close(); });
});
setTimeout(() => { console.log("timeout"); process.exit(0); }, 4000).unref();
`;
const LOOKUP = `
require("node:dns").lookup("example.test", (error) => { console.log(error ? "failed " + error.code : "resolved"); });
setTimeout(() => { console.log("timeout"); process.exit(0); }, 4000).unref();
`;

const inside = (...args: string[]): string => spawnSync("sandbox-exec", ["-p", LOOPBACK_PROFILE, process.execPath, "-e", ...args], { encoding: "utf8", timeout: 20_000 }).stdout.trim();

let cached: Promise<LoopbackBlock> | undefined;

/** Establishes the block, once per process, and shows it effective with a positive control. */
export function loopbackBlock(): Promise<LoopbackBlock> {
  cached ??= establish();
  return cached;
}

async function establish(): Promise<LoopbackBlock> {
  const wrap = (command: string, args: string[]): [string, string[]] => ["sandbox-exec", ["-p", LOOPBACK_PROFILE, command, ...args]];
  if (process.platform !== "darwin") return { effective: false, steps: [{ name: "platform", passed: false, detail: "sandbox-exec exists only on macOS" }], wrap };
  const available = spawnSync("sandbox-exec", ["-p", LOOPBACK_PROFILE, "/usr/bin/true"], { encoding: "utf8" });
  if (available.error !== undefined || available.status !== 0) return { effective: false, steps: [{ name: "available", passed: false, detail: "sandbox-exec is unavailable or cannot apply the profile" }], wrap };
  const server = net.createServer((socket) => socket.end());
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as net.AddressInfo).port;
  const steps: ControlStep[] = [{ name: "listener", passed: true, detail: "a TCP listener runs on loopback outside the block" }];
  try {
    const outside = await new Promise<string>((resolve) => {
      const socket = net.connect({ host: "127.0.0.1", port });
      socket.on("connect", () => (socket.destroy(), resolve("connected")));
      socket.on("error", (error: NodeJS.ErrnoException) => resolve(`error ${error.code ?? ""}`));
    });
    steps.push({ name: "outside-connects", passed: outside === "connected", detail: `a connection from outside the block: ${outside}` });
    const loopback = inside(CONNECT, "127.0.0.1", String(port));
    steps.push({ name: "loopback-connect-permitted", passed: loopback === "connected", detail: `a loopback connection from inside the block: ${loopback}` });
    const serving = inside(LISTEN_AND_CONNECT);
    steps.push({ name: "loopback-listen-permitted", passed: serving === "connected", detail: `a loopback listener and its client from inside the block: ${serving}` });
    const external = inside(CONNECT, "192.0.2.1", "80");
    steps.push({ name: "non-loopback-blocked", passed: /^error (EPERM|EACCES)$/.test(external), detail: `a connection to a non-loopback address from inside the block: ${external}` });
    const lookup = inside(LOOKUP);
    steps.push({ name: "lookup-fails", passed: lookup.startsWith("failed "), detail: `a name lookup from inside the block: ${lookup}` });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  return { effective: steps.every((step) => step.passed), steps, wrap };
}
