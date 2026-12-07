// Test and verification probe only (plan §4.11). Loaded with `node --import` BEFORE any npm code, it replaces
// every network path, the starting of child processes and the creation of workers with functions that record the
// attempt to a file and then throw. It is one layer of three: Node's permission model and an OS-level network block
// stand behind it, so a future npm that changed its order of operations still could not reach the network.
import { createRequire, syncBuiltinESMExports } from "node:module";
import process from "node:process";

const require = createRequire(import.meta.url);
const fs = require("node:fs");
const attemptsFile = process.env["RDD_PROBE_ATTEMPTS"];

function blocked(name) {
  return function blockedFunction() {
    if (attemptsFile !== undefined) fs.appendFileSync(attemptsFile, `${name}\n`);
    throw Object.assign(new Error(`a network or process operation was blocked by the probe: ${name}`), { code: "ERR_PROBE_BLOCKED" });
  };
}

function replace(moduleName, names) {
  const target = require(moduleName);
  for (const name of names) {
    if (typeof target[name] === "function" || name in target) target[name] = blocked(`${moduleName}.${name}`);
  }
}

replace("node:net", ["connect", "createConnection", "createServer"]);
require("node:net").Socket.prototype.connect = blocked("net.Socket.prototype.connect");
replace("node:tls", ["connect", "createServer"]);
replace("node:dgram", ["createSocket"]);
const dns = ["lookup", "lookupService", "resolve", "resolve4", "resolve6", "resolveAny", "resolveCname", "resolveMx", "resolveNs", "resolveSrv", "resolveTxt", "resolvePtr", "resolveSoa", "resolveNaptr", "resolveCaa", "reverse"];
replace("node:dns", dns);
replace("node:dns/promises", dns);
replace("node:http", ["request", "get", "createServer"]);
replace("node:https", ["request", "get", "createServer"]);
replace("node:http2", ["connect", "createServer", "createSecureServer"]);
replace("node:child_process", ["spawn", "spawnSync", "exec", "execSync", "execFile", "execFileSync", "fork"]);
require("node:worker_threads").Worker = blocked("worker_threads.Worker");
process.binding = blocked("process.binding");
process._linkedBinding = blocked("process._linkedBinding");
globalThis.fetch = blocked("fetch");
syncBuiltinESMExports();
