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
//   /exit [code]         ends
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import readline from "node:readline";
import { setTimeout } from "node:timers";

const bin = process.env.RDD_FIXTURE_BIN;
const args = process.argv.slice(2);
const out = (text) => process.stdout.write(`${text}\r\n`);

if (args.length === 1 && args[0] === "--version") {
  const delayFile = path.join(bin, "version-delay");
  const delay = existsSync(delayFile) ? Number(readFileSync(delayFile, "utf8")) : 0;
  setTimeout(() => out("fixture-agent 1.0.0 (not a real agent)"), delay);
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
  const obey = (line) => {
    const [word, ...rest] = line.trim().split(/\s+/);
    const name = rest.join(" ");
    if (word === "/exit") process.exit(Number(name || "0"));
    else if (word === "say") out(name);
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
