// Test-only: a separate process that claims a project and holds the claim until it is killed or its input closes.
//   node claim-holder.mjs <root> [--address <address>] [--child]
// It prints `claimed <pid>` (and `child <pid>` with --child, a sleeping child that must NOT inherit the lock), or `held` / `unavailable <reason>`.
import { spawn } from "node:child_process";
import process from "node:process";
import { setInterval } from "node:timers";
import { claimProject } from "../../dist/server/claim.js";

const [root, ...rest] = process.argv.slice(2);
const address = rest.includes("--address") ? rest[rest.indexOf("--address") + 1] : undefined;
const outcome = claimProject(root);
if (outcome.status !== "claimed") {
  process.stdout.write(outcome.status === "held" ? "held\n" : `unavailable ${outcome.reason}\n`);
  process.exit(outcome.status === "held" ? 3 : 4);
}
if (address !== undefined) outcome.claim.recordAddress(address);
if (!rest.includes("--no-commit")) outcome.claim.commit();
if (rest.includes("--child")) {
  const child = spawn("sleep", ["300"], { stdio: "ignore", detached: true });
  child.unref();
  process.stdout.write(`child ${child.pid}\n`);
}
process.stdout.write(`claimed ${process.pid}\n`);
process.stdin.resume();
process.stdin.on("end", () => {
  outcome.claim.end();
  process.exit(0);
});
setInterval(() => undefined, 1000);
