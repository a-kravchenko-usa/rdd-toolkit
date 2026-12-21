// Runs INSIDE the container (plan §4.7): installs the tarball as a non-root user into a global-style prefix, makes the
// installation read-only, and runs every case of the matrix against the reference bundle made on the host. It prints
// one JSON line. It imports only the copied harness and Node built-ins; the repository is never mounted.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { CASES, classifyChecks, compareResults, freezeTree, installGlobalStyle, npmEnvironment, platformEvidence, runCase } from "/work/harness/index.js";

const checks = [];
const check = (id, passed, detail) => checks.push({ id, status: passed ? "passed" : "failed", detail });
const root = path.join(os.tmpdir(), "rdd-linux-run");
const reference = JSON.parse(readFileSync("/work/reference.json", "utf8"));

check("non-root-user", typeof process.getuid === "function" && process.getuid() !== 0, `uid ${String(process.getuid?.())}`);
// The kernel may list inert virtual devices (tunnel and similar) that are down; what matters is that no interface other than loopback is up.
const interfaces = readFileSync("/proc/net/dev", "utf8").split("\n").slice(2).map((line) => line.split(":")[0].trim()).filter(Boolean);
const state = (name) => { try { return readFileSync(`/sys/class/net/${name}/operstate`, "utf8").trim(); } catch { return "unknown"; } };
const up = interfaces.filter((name) => name !== "lo" && state(name) !== "down");
check("only-loopback-interface", up.length === 0, `interfaces: ${interfaces.map((name) => `${name}(${state(name)})`).join(", ")}; up other than loopback: ${up.join(", ") || "none"}`);
const connectOutcome = await new Promise((resolve) => {
  const socket = net.connect({ host: "192.0.2.1", port: 80 });
  socket.setTimeout(3000, () => { socket.destroy(); resolve("timeout"); });
  socket.on("connect", () => { socket.destroy(); resolve("connected"); });
  socket.on("error", (error) => resolve(`error ${error.code}`));
});
check("non-loopback-connection-fails", connectOutcome !== "connected", `a connection to a non-loopback address: ${connectOutcome}`);

let installation;
try {
  installation = installGlobalStyle("/work/rdd-toolkit-2.1.0.tgz", path.join(root, "prefix"), npmEnvironment(path.join(root, "home")));
  check("install-offline-from-tarball", true, "global-style install with the registry unreachable");
  freezeTree(installation.root);
  check("installation-made-read-only", true, "every command ran against a read-only installation");
} catch (error) {
  check("install-offline-from-tarball", false, String(error.message).slice(0, 300));
}
// Story v2.2/004 (tier V2): an x64 program under Rosetta makes `$HOME/.cache/rosetta` for itself, whatever the program is (shown here with `node -e 1` alone in a fresh home, no Toolkit code
// involved). Where the emulator does that, exactly those two entries are not counted as a change of the home by the Toolkit; the check below records that this was so. Nothing else is ignored.
const probeHome = path.join(root, "emulator-probe");
spawnSync("mkdir", ["-p", probeHome]);
spawnSync(process.execPath, ["-e", "1"], { env: { HOME: probeHome, PATH: "/usr/local/bin:/usr/bin:/bin" } });
const emulatorWrites = spawnSync("ls", ["-A", path.join(probeHome, ".cache")], { encoding: "utf8" }).stdout.trim() === "rosetta";
check("emulator-home-artifact", true, emulatorWrites ? "the emulator (Rosetta) writes .cache/rosetta in the home of every x64 program: those two entries are not counted as a change by the Toolkit" : "no emulator artifact in a fresh home: nothing is ignored");
const significant = (lines) => (emulatorWrites ? lines.filter((line) => !/ home: \.cache\/(rosetta\/)?: dir \| \(absent\)$/.test(line)) : lines);

if (installation !== undefined) {
  const subject = { label: "installed", node: process.execPath, script: installation.script };
  for (const definition of CASES) {
    const mine = runCase(definition, subject, path.join(root, "cases"));
    const expected = reference[definition.id];
    const differences = expected === undefined ? [`no reference for ${definition.id}`] : significant(compareResults(mine, expected));
    const exits = mine.observations.map((observation) => observation.exit);
    const exitsMatch = JSON.stringify(exits) === JSON.stringify(definition.exits);
    check(`case:${definition.id}`, differences.length === 0 && exitsMatch, differences.slice(0, 3).join("; ") + (exitsMatch ? "" : ` exits ${JSON.stringify(exits)}`));
  }
  // Studio, started from the installation (Story v2.2/004): the page's way in, a document, a terminal, the review and every ending.
  const { mkdirSync } = await import("node:fs");
  mkdirSync(path.join(root, "studio"), { recursive: true });
  const { runStudioChecks } = await import("/work/studio-checks.mjs");
  await runStudioChecks({ script: installation.script, root: path.join(root, "studio"), check });
  // For the second phase, which the host runs after it prepared the container as the root user.
  mkdirSync(path.join(root, "capabilities"), { recursive: true });
  writeFileSync(path.join(root, "installation.json"), JSON.stringify({ script: installation.script }));
}
const mountinfo = readFileSync("/proc/self/mountinfo", "utf8").split("\n").filter(Boolean).map((line) => line.split(" ")[4]);
const spawned = (command, args) => { const r = spawnSync(command, args, { encoding: "utf8" }); return r.status === 0 ? r.stdout.trim() : null; };
const result = { checks, summary: classifyChecks(checks), platform: platformEvidence(process.execPath, "npm"), uid: process.getuid?.(), uname: spawned("uname", ["-a"]), mounts: mountinfo };
process.stdout.write(`${JSON.stringify(result)}\n`);
