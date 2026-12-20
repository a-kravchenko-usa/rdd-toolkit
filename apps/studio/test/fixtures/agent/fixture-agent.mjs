// Story v2/010 (NFR-6, VC-18): the FIXTURE AGENT. It stands in for the recorded agent in tests and in the Product Owner's by-hand scenarios: it
// is not an agent, it calls no model, no network and no other program, and it is only ever reached through a small wrapper script that a test
// (or the synthetic-project script) puts in a temporary `bin` directory under the agent's executable name.
//
// It answers `--version` (after the delay in `<bin>/version-delay`, in milliseconds, if that file exists), appends the arguments it was given to
// `<bin>/arguments.log` (outside the project), prints them, and then obeys one command word per line:
//
//   plan                 records `2. Plan` as `In Progress` in the Story named by its prompt
//   story <NNN-name>     creates that Story in v2, with its hub (Specify `Completed`)
//   version <name>       creates that version folder with an `In Development` hub and an empty `stories/`, as a registration does
//   fixes <name>         creates that fix workspace in v2
//   say <words>          prints the words
//   turns <name>         plays `<bin>/<name>.json`: a list of steps, `{ "wait": ms }`, `{ "status": payload }` or `{ "event": payload }` (Story v3/006)
//   bracketed on|off     asks the terminal to bracket pasted text (`ESC[?2004h`) or stops asking (`ESC[?2004l`), as an agent's prompt does (Story v2.1/011)
//   capture              from then on, records every byte it is sent, as one hexadecimal line for each piece received, in `<bin>/input.log`; the
//                        terminal is put in raw mode, so a bracketed paste arrives as it was written, with nothing held back or echoed (Story v2.1/011)
//   /exit [code]         ends
//
// `turns` reports as the agent it stands in for does: a status goes to the status line command and an event to its hook, each given in the
// session's `--settings` (or to the one command given with `--report`), run by a shell with the payload on standard input. It never waits for
// them, and appends what each did to `<bin>/reports.log`. Without such an argument a step reports nothing.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import readline from "node:readline";
import { Buffer } from "node:buffer";
import { performance } from "node:perf_hooks";
import { setTimeout } from "node:timers";

const bin = process.env.RDD_FIXTURE_BIN;
const args = process.argv.slice(2);
const out = (text) => process.stdout.write(`${text}\r\n`);

if (args.length === 1 && args[0] === "--version") {
  const delayFile = path.join(bin, "version-delay");
  const delay = existsSync(delayFile) ? Number(readFileSync(delayFile, "utf8")) : 0;
  setTimeout(() => out("fixture-agent 1.0.0 (not a real agent)"), delay);
} else if (args[0] === "-p" && /^\/rename /.test(args[1] ?? "")) {
  // Story v3/007: the agent's `/rename` in print mode, as Claude Code runs it: no model, no turn, no conversation. It records the call in `renames.log` (not in `arguments.log`, which counts starts)
  // and, in the mode `<bin>/rename-mode` names, answers "Session renamed to: <name>" (default `ok`, which also keeps the name in `session-names.json`, the fixture's own session record),
  // answers something else (`wrong`), ends with status 1 (`fail`) or never ends (`hang`).
  const name = args[1].slice("/rename ".length);
  const id = args[args.indexOf("--resume") + 1];
  const modeFile = path.join(bin, "rename-mode");
  const mode = existsSync(modeFile) ? readFileSync(modeFile, "utf8").trim() : "ok";
  appendFileSync(path.join(bin, "renames.log"), `${JSON.stringify({ arguments: args, cwd: process.cwd(), pid: process.pid, mode })}\n`);
  if (mode === "hang") setTimeout(() => undefined, 600000);
  else if (mode === "fail") process.exit(1);
  else if (mode === "wrong") {
    out("Nothing was renamed");
    process.exit(0);
  } else {
    const recordFile = path.join(bin, "session-names.json");
    const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, "utf8")) : {};
    record[id] = name;
    writeFileSync(recordFile, JSON.stringify(record));
    out(`Session renamed to: ${name}`);
    process.exit(0);
  }
} else {
  appendFileSync(path.join(bin, "arguments.log"), `${JSON.stringify({ arguments: args, cwd: process.cwd(), pid: process.pid })}\n`);
  out(`FIXTURE AGENT (not a real agent) arguments: ${JSON.stringify(args)}`);
  const prompt = args[args.length - 1] ?? "";
  const story = /knowledge\/ongoing\/[^/\s]+\/stories\/[^/\s]+/.exec(prompt)?.[0];
  const write = (relative, text) => {
    const file = path.join(process.cwd(), ...relative.split("/"));
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  };
  const stages = ["1. Specify", "2. Plan", "3. Sandbox", "4. Tasks", "5. Implement", "6. Reconcile"];
  const hub = (name) =>
    [`# ${name}`, "", `- **Name:** ${name}`, "- **Version:** v2", "", "## Stages", "", "| Stage | Status | Artifact |", "|---|---|---|", ...stages.map((label, i) => `| ${label} | ${i === 0 ? "Completed" : "Not Started"} | [x.md](./x.md) |`), ""].join("\n");
  const given = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const settings = JSON.parse(given("--settings") ?? "{}");
  const commandOf = (step) => given("--report") ?? (step.status === undefined ? settings.hooks?.[step.event.hook_event_name]?.[0]?.hooks?.[0]?.command : settings.statusLine?.command);
  const deliver = (step) => {
    const command = commandOf(step);
    if (command === undefined) return;
    const started = performance.now();
    let output = "";
    const child = spawn("/bin/sh", ["-c", command], { stdio: ["pipe", "pipe", "pipe"] });
    for (const stream of [child.stdout, child.stderr]) stream.on("data", (chunk) => (output += String(chunk)));
    child.stdin.on("error", () => undefined);
    child.on("close", (code) => appendFileSync(path.join(bin, "reports.log"), `${JSON.stringify({ code, output, ms: performance.now() - started })}\n`));
    child.stdin.end(JSON.stringify(step.status ?? step.event));
  };
  const turns = async (name) => {
    for (const step of JSON.parse(readFileSync(path.join(bin, `${name}.json`), "utf8"))) {
      if (step.wait !== undefined) await new Promise((resolve) => setTimeout(resolve, step.wait));
      else deliver(step);
    }
    out(`played ${name}`);
  };
  const obey = (line) => {
    const [word, ...rest] = line.trim().split(/\s+/);
    const name = rest.join(" ");
    if (word === "/exit") process.exit(Number(name || "0"));
    else if (word === "say") out(name);
    else if (word === "bracketed" && (name === "on" || name === "off")) process.stdout.write(name === "on" ? "\x1b[?2004h" : "\x1b[?2004l");
    else if (word === "capture") {
      if (process.stdin.isTTY) process.stdin.setRawMode(true);
      process.stdin.on("data", (chunk) => appendFileSync(path.join(bin, "input.log"), `${Buffer.from(chunk).toString("hex")}\n`));
      out("capturing");
    }
    else if (word === "turns") void turns(name);
    else if (word === "plan" && story !== undefined) {
      const file = `${story}/${path.posix.basename(story)}.md`;
      write(file, readFileSync(path.join(process.cwd(), ...file.split("/")), "utf8").replace(/(\| 2\. Plan \| )[^|]+\|/, "$1In Progress |"));
      out("recorded Plan In Progress");
    } else if (word === "story" && name !== "") {
      write(`knowledge/ongoing/v2/stories/${name}/${name}.md`, hub(name));
      out(`created Story ${name}`);
    } else if (word === "version" && name !== "") {
      write(`knowledge/ongoing/${name}/${name}.md`, ["# Version", "", "- **Status:** In Development", "- **Base Version:** —", "- **Created:** 2026-12-12", "- **Released:** —", "", "## Stories", "", "| Story | Status |", "|---|---|", ""].join("\n"));
      mkdirSync(path.join(process.cwd(), "knowledge", "ongoing", name, "stories"), { recursive: true });
      out(`created version ${name}`);
    } else if (word === "fixes" && name !== "") {
      write(`knowledge/ongoing/v2/fixes/${name}/01-problem.md`, "# Problem\n");
      out(`created fix workspace ${name}`);
    }
  };
  readline.createInterface({ input: process.stdin, terminal: false }).on("line", obey);
  // Stays running until told to end or until its terminal ends.
  process.stdin.resume();
}
