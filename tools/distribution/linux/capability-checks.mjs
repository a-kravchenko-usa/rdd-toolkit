// Runs INSIDE the container after the root user removed `flock` and planted a tripwire `xdg-open` (Story v2.2/004, plan §5, SC-006, FR-004, AC-004): one capability is missing at a
// time and Studio says so, or degrades as specified, and never substitutes something weaker. Usage: node capability-checks.mjs <installed script> <work folder> refusal|degrade.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { pageSession, prepareProject, sleep, snapshotOf, startStudio, until } from "./studio-wire.mjs";

const [script, root, mode] = process.argv.slice(2);
const checks = [];
const check = (id, passed, detail) => checks.push({ id, status: passed ? "passed" : "failed", detail });
const home = path.join(root, "capability-home");
mkdirSync(home, { recursive: true });
const { project } = prepareProject(script, root, home);
const lock = path.join(project, ".rdd", "studio.lock");
const tripwire = "/tmp/xdg-open-ran";
rmSync(tripwire, { force: true });

if (mode === "refusal") try {
  // Without flock: refused with the reason, before any file of the project is touched.
  const before = snapshotOf(project);
  const refused = startStudio(script, project, home);
  const refusal = await refused.done;
  check("capability-flock-missing-refused", refusal.code !== 0 && /\/usr\/bin\/flock/.test(refused.errors()) && JSON.stringify(snapshotOf(project)) === JSON.stringify(before) && !existsSync(lock), `exit ${String(refusal.code)}; ${refused.errors().trim().slice(0, 160)}; the project is byte for byte the same`);
} catch (error) {
  check("capability-flock-missing-refused", false, String(error?.message ?? error).slice(0, 300));
}

// The program is back for the rest (the root user restored it) when this script is started a second time with `degrade`; the first run (`refusal`) covers only the refusal.
if (mode === "degrade") {
  // Without the terminal component: terminals unavailable (missing), the rest works.
  try {
    const copy = path.join(root, "installation-copy");
    // The installation is read-only; the copy is not, and is the only thing changed (the installation itself stays as it was installed).
    const copied = spawnSync("cp", ["-r", "--no-preserve=mode", path.dirname(path.dirname(script)), copy], { encoding: "utf8" });
    if (copied.status !== 0) throw new Error(`the installation could not be copied: ${copied.stderr}`);
    for (const arch of ["linux-x64", "linux-arm64"]) rmSync(path.join(copy, "lib", "node-pty", "prebuilds", arch), { recursive: true, force: true });
    const studio = startStudio(path.join(copy, path.relative(path.dirname(path.dirname(script)), script)), project, home);
    const page = await pageSession(await studio.launchAddress());
    page.wire.send({ type: "create", cols: 80, rows: 24 });
    await until(() => page.wire.of("create-result").length > 0, "the terminal answer", 10_000);
    const answer = page.wire.of("create-result")[0];
    page.wire.send({ type: "doc-open", id: 1, path: "knowledge/fundamental/note.md" });
    await until(() => page.wire.binary.some((frame) => frame[0] === 2), "a document", 10_000);
    check("capability-terminal-missing", answer.outcome === "unavailable" && answer.reason === "missing", `create-result: ${JSON.stringify(answer)}; documents still open`);
    studio.child.kill("SIGTERM");
    await studio.done;
  } catch (error) {
    check("capability-terminal-missing", false, String(error?.message ?? error).slice(0, 300));
  }
  // Without Git on the search path: the review says no Git, the rest works.
  try {
    const studio = startStudio(script, project, home, { path: path.dirname(process.execPath) });
    const page = await pageSession(await studio.launchAddress());
    page.wire.send({ type: "tree-read", seq: 1, window: false });
    await until(() => page.wire.of("tree-state").length > 0, "the review", 10_000);
    const state = page.wire.of("tree-state")[0].state;
    page.wire.send({ type: "create", cols: 80, rows: 24 });
    await until(() => page.wire.of("create-result").length > 0, "the terminal answer", 10_000);
    check("capability-git-missing", state.kind === "unknown" && state.reason === "no-git" && page.wire.of("create-result")[0].outcome === "created", `tree-state: ${JSON.stringify(state)}; a terminal still opens`);
    studio.child.kill("SIGTERM");
    await studio.done;
  } catch (error) {
    check("capability-git-missing", false, String(error?.message ?? error).slice(0, 300));
  }
  // Without a graphical session: no opener runs and the launch address is printed; with one, the opener is asked once with the address as its only argument (the positive control).
  try {
    const without = startStudio(script, project, home, { open: true });
    const launch = await without.launchAddress();
    await sleep(800);
    check("capability-no-graphical-session", !existsSync(tripwire) && /no graphical session/.test(without.output() + without.errors()) && launch.length > 0, "no opener was run, the launch address was printed and the reason was said");
    without.child.kill("SIGTERM");
    await without.done;
    const withDisplay = startStudio(script, project, home, { open: true, env: { DISPLAY: ":0" } });
    await withDisplay.address();
    await until(() => existsSync(tripwire), "the opener's tripwire", 10_000);
    const lines = readFileSync(tripwire, "utf8").trim().split("\n");
    check("capability-opener-positive-control", lines.length === 2 && lines[0] === "1" && /^http:\/\/127\.0\.0\.1:\d+\/launch\?key=/.test(lines[1] ?? ""), `the stand-in opener was run once with ${String(lines[0])} argument and the launch address`);
    withDisplay.child.kill("SIGTERM");
    await withDisplay.done;
  } catch (error) {
    check("capability-no-graphical-session", false, String(error?.message ?? error).slice(0, 300));
  }
}
void readdirSync;
void writeFileSync;
process.stdout.write(`${JSON.stringify({ checks })}\n`);
