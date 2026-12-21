// Runs INSIDE the container (Story v2.2/004, plan §5, SC-001 and AC-001, AC-009, AC-015): the installed package's `rdd studio` as a page and a shell user would use it, from a
// read-only installation, as a normal user, with the network off. Each check is recorded as passed or failed with what was seen; nothing is inferred.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Buffer } from "node:buffer";
import { URL } from "node:url";
import { openWire, pageSession, prepareProject, request, sleep, snapshotOf, startStudio, until } from "./studio-wire.mjs";

const textOf = (wire, session) => {
  const id = Buffer.from(session, "hex");
  return Buffer.concat(wire.binary.filter((frame) => frame[0] === 1 && frame.subarray(1, 17).equals(id)).map((frame) => frame.subarray(17))).toString("utf8");
};

/** The addresses the kernel lists as listening on `port`, from both tables. */
const listeners = (port) => {
  const found = [];
  for (const table of ["/proc/net/tcp", "/proc/net/tcp6"]) {
    for (const line of readFileSync(table, "utf8").split("\n").slice(1)) {
      const columns = line.trim().split(/\s+/);
      if (columns[3] !== "0A") continue;
      const [address, hex] = (columns[1] ?? "").split(":");
      if (Number.parseInt(hex ?? "", 16) === port) found.push(address);
    }
  }
  return found;
};

const processes = () => {
  const result = [];
  for (const name of readdirSync("/proc")) {
    if (!/^\d+$/.test(name)) continue;
    try {
      result.push({ pid: Number(name), command: readFileSync(`/proc/${name}/cmdline`, "utf8").split("\0").join(" ").trim() });
    } catch {
      // The process ended while the list was made.
    }
  }
  return result;
};

const frameSave = (id, file, base, body) => {
  const json = Buffer.from(JSON.stringify({ id, path: file, base }));
  const head = Buffer.alloc(5);
  head[0] = 16;
  head.writeUInt32BE(json.length, 1);
  return Buffer.concat([head, json, Buffer.from(body)]);
};

const contentOf = (wire, id) => {
  for (const frame of wire.binary) {
    if (frame[0] !== 2) continue;
    const length = frame.readUInt32BE(1);
    const header = JSON.parse(frame.subarray(5, 5 + length).toString("utf8"));
    if (header.id === id) return { header, bytes: frame.subarray(5 + length) };
  }
  return undefined;
};

export async function runStudioChecks({ script, root, check }) {
  const home = path.join(root, "studio-home");
  mkdirSync(home, { recursive: true });
  const prepared = prepareProject(script, root, home);
  const { project, git } = prepared;
  const lock = path.join(project, ".rdd", "studio.lock");
  // Studio's private folders in the temporary directory: the report socket's, made and removed with an instance, and the image attachments' tree, whose folder of the instance is.
  const studioFolders = () => readdirSync(os.tmpdir()).filter((name) => name.startsWith("rdd-studio") && !name.startsWith("rdd-studio-attachments-")).sort();
  const attachmentFolders = () => readdirSync(os.tmpdir()).filter((name) => name.startsWith("rdd-studio-attachments-")).flatMap((name) => readdirSync(path.join(os.tmpdir(), name)));
  const tmpBefore = studioFolders();
  const studio = startStudio(script, project, home);
  let page;
  let session;
  try {
    const launch = await studio.launchAddress();
    const address = await studio.address();
    const port = Number(new URL(address).port);
    check("studio-ready", /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/$/.test(address), `the ready report names ${address}`);
    const bound = listeners(port);
    check("studio-loopback-only", bound.length > 0 && bound.every((entry) => entry === "0100007F"), `listening sockets on port ${String(port)}: ${bound.join(", ")}`);
    page = await pageSession(launch);
    const again = await request(port, new URL(launch).pathname + new URL(launch).search, ["Sec-Fetch-Site: none"]);
    check("studio-launch-single-use", again.status === 403, `the launch address used a second time answered ${String(again.status)}`);
    check("studio-lock-held", existsSync(lock) && JSON.parse(readFileSync(lock, "utf8")).pid === studio.child.pid, `${path.relative(project, lock)} names process ${String(studio.child.pid)}`);

    // Observation: a change from outside reaches the page.
    writeFileSync(path.join(project, "knowledge", "fundamental", "outside.md"), "made outside Studio\n");
    let seen = false;
    try {
      await until(() => JSON.stringify(page.wire.texts).includes("outside.md"), "the external file in the state", 15_000);
      seen = true;
    } catch {
      seen = false;
    }
    check("studio-observation", seen, "a file created outside Studio reaches the connected page");

    // Documents: open, edit, save, and the bytes on disk are exactly the bytes sent.
    page.wire.send({ type: "doc-open", id: 1, path: "knowledge/fundamental/note.md" });
    await until(() => contentOf(page.wire, 1) !== undefined, "the document", 10_000);
    const opened = contentOf(page.wire, 1);
    const wanted = "# Note\n\nsaved by the installed check: héllo 日本\n";
    page.wire.sendBinary(frameSave(2, "knowledge/fundamental/note.md", opened.header.version, wanted));
    let saved = false;
    try {
      await until(() => page.wire.texts.some((message) => message.type === "doc-saved" && message.id === 2), "the save", 10_000);
      saved = true;
    } catch {
      saved = false;
    }
    check("studio-document-save", saved && readFileSync(path.join(project, "knowledge", "fundamental", "note.md"), "utf8") === wanted && readdirSync(path.join(project, "knowledge", "fundamental")).every((name) => !name.includes(".rdd-save-")), "the saved file holds exactly the bytes sent and no temporary file remains");

    // Terminals: a login shell in the project, a command, a size, a background job.
    page.wire.send({ type: "create", cols: 100, rows: 30 });
    await until(() => page.wire.of("create-result").length > 0, "the terminal", 10_000);
    const created = page.wire.of("create-result")[0];
    check("studio-terminal-created", created.outcome === "created", `create-result: ${JSON.stringify(created)}`);
    session = created.id;
    page.wire.send({ type: "attach", session });
    await until(() => page.wire.of("snapshot").length > 0, "the screen", 10_000);
    const type = (data) => page.wire.send({ type: "input", session, data });
    type("echo RDD-TERMINAL-$((20+22)); pwd\n");
    await until(() => textOf(page.wire, session).includes("RDD-TERMINAL-42"), "the command's output", 10_000);
    check("studio-terminal-command", textOf(page.wire, session).includes(`${project}\r\n`), "the shell runs in the project folder and prints a command's output");
    page.wire.send({ type: "resize", session, cols: 120, rows: 40 });
    let sized = false;
    for (let round = 0; round < 30 && !sized; round++) {
      type("stty size\n");
      await sleep(200);
      sized = /[\r\n]40 120\r\n/.test(textOf(page.wire, session));
    }
    check("studio-terminal-resize", sized, sized ? "the program sees the new size (40 rows, 120 columns)" : `the program never printed 40 120; the output ended with ${JSON.stringify(textOf(page.wire, session).slice(-160))}`);
    type("sleep 300 &\n");
    await sleep(500);

    // Working Tree Review lists exactly the files that Git says changed.
    const oracle = git("git", ["status", "--porcelain=v1", "-uall"]).stdout.split("\n").filter(Boolean).map((line) => line.slice(3)).filter((file) => !file.startsWith(".rdd/")).sort();
    page.wire.send({ type: "tree-read", seq: 1, window: false });
    await until(() => page.wire.of("tree-state").length > 0, "the review", 10_000);
    const state = page.wire.of("tree-state")[0].state;
    const listed = state.kind === "changes" ? state.files.map((file) => file.path).sort() : [];
    check("studio-review", state.kind === "changes" && JSON.stringify(listed) === JSON.stringify(oracle) && oracle.length >= 2, `the review lists ${JSON.stringify(listed)}; Git says ${JSON.stringify(oracle)} (Studio's own state folder `.rdd/` is not reviewed)`);
  } catch (error) {
    check("studio-run", false, String(error?.message ?? error).slice(0, 300));
  }

  // The orderly end: SIGTERM, exit status 0, nothing of Studio's left.
  const stoppedAt = Date.now();
  studio.child.kill("SIGTERM");
  const ended = await studio.done;
  await sleep(300);
  const left = processes().filter((entry) => /sleep 300/.test(entry.command));
  const tmpAfter = studioFolders();
  check("studio-sigterm", ended.code === 0 && ended.signal === null && Date.now() - stoppedAt < 8_000, `exit ${String(ended.code)} in ${String(Date.now() - stoppedAt)} ms`);
  check("studio-cleanup", !existsSync(lock) && left.length === 0 && JSON.stringify(tmpAfter) === JSON.stringify(tmpBefore) && attachmentFolders().length === 0, `lock file ${existsSync(lock) ? "present" : "gone"}; background jobs left: ${String(left.length)}; Studio's temporary folders: before ${tmpBefore.length}, after ${tmpAfter.length}; attachment instance folders left: ${String(attachmentFolders().length)}`);
  check("studio-stderr-quiet", studio.errors() === "", studio.errors().slice(0, 200));

  // SIGINT and SIGHUP end it the same way.
  for (const signal of ["SIGINT", "SIGHUP"]) {
    const before = snapshotOf(project).filter((line) => !line.includes("knowledge/fundamental/outside.md"));
    const next = startStudio(script, project, home);
    await next.address();
    next.child.kill(signal);
    const finished = await next.done;
    check(`studio-${signal.toLowerCase()}`, finished.code === 0 && finished.signal === null && !existsSync(lock), `exit ${String(finished.code)}; lock file ${existsSync(lock) ? "present" : "gone"}`);
    const after = snapshotOf(project).filter((line) => !line.includes("knowledge/fundamental/outside.md"));
    check(`studio-${signal.toLowerCase()}-project`, JSON.stringify(before) === JSON.stringify(after), "the project is the same after the run (the lock file is gone)");
  }
  void openWire;
}
