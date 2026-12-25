import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ForegroundPort } from "../src/server/terminal/activity/foreground.js";
import { createSystemForeground } from "../src/server/terminal/activity/foreground.js";
import type { TerminalRegistry } from "../src/server/terminal/index.js";
import { cleanupRoots, startInstance } from "./clients.js";
import type { TestInstance } from "./clients.js";
import { authenticated, claimed, launch } from "./terminal-client.js";
import type { Json, TerminalClient } from "./terminal-client.js";
import { createHarness, waitUntil } from "./terminal-harness.js";
import type { Harness } from "./terminal-harness.js";

// Story v3.1.1/003, slice 1 (FR-004 to FR-007, FR-011, FR-020, FR-021; AC-001 to AC-005, AC-018, AC-020, AC-023): an ordinary command in a
// real shell, seen as a page sees it through the channel, with the real `ps` and `stty`. The times are shortened; the rules are the same.

vi.setConfig({ testTimeout: 60_000 });
let harness: Harness;
beforeAll(async () => {
  harness = await createHarness();
});
const running: TestInstance[] = [];
afterEach(async () => {
  for (const instance of running.splice(0)) await instance.stop("SIGINT");
  cleanupRoots();
});
afterAll(async () => {
  await harness.dispose();
});

const TUNING = { activityIntervalMs: 200, activitySettleMs: 400, workingAfterMs: 1_200, pulseForMs: 2_000 };
const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** A page with one terminal at its prompt, and a count of the questions asked of the system. */
async function terminal(options: { foreground?: Partial<ForegroundPort> } = {}) {
  let registry: TerminalRegistry | undefined;
  const questions = { count: 0 };
  const system = createSystemForeground(1_000, 1024 * 1024);
  const instance = await startInstance({
    hooks: {
      terminal: {
        shell: harness.shellPorts,
        tuning: TUNING,
        control: (created) => void (registry = created),
        foreground: { processes: (ttys) => ((questions.count += 1), system.processes(ttys)), ...options.foreground },
      },
    },
  });
  running.push(instance);
  await waitUntil(() => registry !== undefined, 5_000, "the registry");
  const browser = await launch(instance);
  const { client, capability } = await claimed(instance, browser);
  client.send({ type: "create", cols: 100, rows: 30 });
  const id = (await client.next("create-result"))["id"] as string;
  const session = (registry as unknown as TerminalRegistry).get(id)!;
  let printed = "";
  session.onOutput((chunk) => void (printed += chunk.toString("utf8")));
  const type = (data: string): void => client.send({ type: "input", session: id, data });
  await waitUntil(() => printed.includes("\x1b[?2004h") || session.seq > 0, 20_000, "the first output");
  // the shell is at its prompt once a line typed to it has been carried out
  type("echo rea''dy\n");
  // only the command's output holds the word whole (the typed line has quotes in it); Linux's bash puts a control sequence before it
  await waitUntil(() => printed.includes("ready\r\n"), 20_000, "the prompt");
  await pause(1_200);
  return { instance, registry: registry as unknown as TerminalRegistry, client, capability, browser, id, type, questions, session, printed: () => printed };
}

/** What the page was told about the terminal, in order, each as a short word. */
const told = (client: TerminalClient): string[] =>
  client.of("terminal-activity").map((message) => {
    const activity = message["activity"] as Json | null;
    if (activity === null) return "none";
    return activity["state"] === "working" ? (activity["pulse"] === true ? "working" : "working, still") : (activity["state"] as string);
  });
const until = (client: TerminalClient, last: string, ms = 20_000): Promise<void> => client.waitFor(() => told(client).at(-1) === last, `"${last}"; told so far: ${told(client).join(" | ")}`, ms);

describe("an ordinary command in a real shell", () => {
  it("colors nothing at the prompt, after a short command or for words, and asks nothing while the shell is free", async () => {
    const t = await terminal();
    t.type("sleep 0.3; echo 'Done. Waiting for permission'\n");
    await pause(2_500);
    expect(told(t.client)).toEqual([]);
    const settled = t.questions.count;
    await pause(1_500);
    expect(t.questions.count).toBe(settled);
  });

  it("is working while a command with a child command and a second command runs, stills, and finished at the end, without a finished between", async () => {
    const t = await terminal();
    writeFileSync(harness.stateFile("check.sh"), "sleep 2\nsh -c 'sleep 1.5'\n");
    t.type(`sh ${JSON.stringify(harness.stateFile("check.sh"))}; sleep 1.5\n`);
    await until(t.client, "working");
    await until(t.client, "finished");
    expect(told(t.client)).toEqual(["working", "working, still", "finished"]);
    expect(t.client.of("terminal-activity").at(-1)).toEqual({ type: "terminal-activity", session: t.id, activity: { state: "finished", failed: false, id: 1 } });

    // a second page, and the same page after a reload, are told the same after the list (FR-021)
    const second = await authenticated(t.instance, t.browser.cookie, t.capability);
    await second.waitFor((client) => client.of("terminal-activity").length === 1, "the activity of the terminals");
    expect(told(second)).toEqual(["finished"]);
    expect(second.texts.findIndex((message) => message["type"] === "terminals")).toBeLessThan(second.texts.findIndex((message) => message["type"] === "terminal-activity"));
  });

  it("shows nothing for a pager or a program that reads single keys, open or closed", async () => {
    const t = await terminal();
    writeFileSync(harness.stateFile("page.txt"), "one\n");
    for (const [start, stop] of [
      [`less ${JSON.stringify(harness.stateFile("page.txt"))}\n`, "q"],
      [`${JSON.stringify(process.execPath)} -e 'process.stdin.setRawMode(true); process.stdin.on("data", () => process.exit(0))'\n`, "x"],
    ] as const) {
      t.type(start);
      await pause(3_000);
      t.type(stop);
      await pause(1_500);
    }
    expect(told(t.client)).toEqual([]);
  });

  it("is not finished when suspended, and works and finishes again in the foreground", async () => {
    const t = await terminal();
    t.type("sleep 7\n");
    await until(t.client, "working");
    t.type("\x1a");
    await until(t.client, "none");
    await pause(1_000);
    t.type("fg\n");
    await until(t.client, "working");
    await until(t.client, "finished");
    expect(told(t.client).filter((word) => word === "finished")).toHaveLength(1);
  });

  it("tells the page to show nothing when the terminal is closed", async () => {
    const t = await terminal();
    t.type("sleep 20\n");
    await until(t.client, "working");
    t.client.send({ type: "close", session: t.id, confirmed: true });
    await t.client.waitFor((client) => client.of("close-result").length > 0, "the close");
    expect(told(t.client)).toContain("none");
    expect(t.registry.activities()).toEqual([]);
  });

  it("shows no state when the system gives no answer, and the terminal works as before (AC-018)", async () => {
    const t = await terminal({ foreground: { processes: () => Promise.resolve(undefined) } });
    t.type("sleep 2; echo af''ter\n");
    await waitUntil(() => t.printed().includes("after\r\n"), 20_000, "the command's end");
    await pause(1_000);
    expect(told(t.client)).toEqual([]);
  });
});

/**
 * A program that asks whether reports are understood, waits for the answer and then, for each key it receives, reports the next of the given
 * bodies (`kill` ends it by a signal). It writes what it received before the first key to a file, so that nothing but the answer is in it.
 */
const REPORTER = `
  import { writeFileSync } from "node:fs";
  const [received, ...steps] = process.argv.slice(2);
  const say = (body) => process.stdout.write("\\x1b]7501;" + body + "\\x1b\\\\");
  let got = "";
  let ready = false;
  process.stdin.setRawMode(true);
  process.stdin.on("data", (data) => {
    if (!ready) {
      got += data.toString("latin1");
      if (!got.endsWith("question,auth\\x1b\\\\")) return;
      setTimeout(() => {
        writeFileSync(received, got);
        ready = true;
        process.stdout.write("\\r\\narmed\\r\\n");
      }, 300);
      return;
    }
    const step = steps.shift();
    if (step === undefined) process.exit(0);
    if (step === "kill") process.kill(process.pid, "SIGKILL");
    say(step);
    if (steps.length === 0) setTimeout(() => process.exit(0), 100);
  });
  say("?");
`;
const reporter = (name: string, steps: readonly string[]): { args: string[]; received: string } => {
  writeFileSync(harness.stateFile("reporter.mjs"), REPORTER);
  const received = harness.stateFile(name);
  return { args: [harness.stateFile("reporter.mjs"), received, ...steps], received };
};
const ANSWER = "\x1b]7501;?:states=idle,working,done,blocked,error:kinds=permission,question,auth\x1b\\";

describe("a program that reports its state, in a real terminal", () => {
  const STEPS = ["state=working:id=b", "state=blocked:id=a", "state=working:id=a", "state=done:id=b", "state=done:id=a", "state=error", "state=idle"];
  const EXPECTED = ["working", "waiting", "working", "finished", "finished", "none"];

  it("gives the states it reports, one part waiting while another works, each within a second, in a terminal the user opened (AC-006, AC-008)", async () => {
    const t = await terminal();
    const program = reporter("received-shell", STEPS);
    t.type(`${JSON.stringify(process.execPath)} ${program.args.map((arg) => JSON.stringify(arg)).join(" ")}\n`);
    await waitUntil(() => t.printed().includes("armed"), 20_000, "the answer to the program");
    expect(readFileSync(program.received, "latin1")).toBe(ANSWER);
    // the program takes the keyboard, so nothing shows before it reports
    expect(told(t.client)).toEqual([]);
    for (const [index, expected] of ["working", "waiting", "working", "working", "finished", "finished", "none"].entries()) {
      await pause(400);
      const sent = Date.now();
      t.type("\r");
      await until(t.client, expected, 1_000).catch((error: unknown) => {
        throw new Error(`step ${String(index)} after ${String(Date.now() - sent)} ms: ${String(error)}`);
      });
    }
    expect(told(t.client)).toEqual(EXPECTED);
  });

  it("gives them in a terminal started by a command too, with a failed result told as one", async () => {
    const t = await terminal();
    const program = reporter("received-command", ["state=working", "state=blocked", "state=error"]);
    const outcome = await t.registry.create(80, 24, { executable: process.execPath, arguments: program.args, started: "check" });
    if (outcome.outcome !== "created") throw new Error(`no terminal: ${outcome.outcome}`);
    const session = outcome.session;
    const id = session.id;
    let printed = "";
    session.onOutput((chunk) => void (printed += chunk.toString("utf8")));
    await waitUntil(() => printed.includes("armed"), 20_000, "the answer to the program");
    expect(readFileSync(program.received, "latin1")).toBe(ANSWER);
    const own = () => t.client.of("terminal-activity").filter((message) => message["session"] === id).map((message) => message["activity"]);
    for (const expected of [{ state: "working", pulse: true }, { state: "waiting" }, { state: "finished", failed: true, id: 1 }]) {
      await pause(400);
      session.write("\r");
      await t.client.waitFor(() => JSON.stringify(own().at(-1)) === JSON.stringify(expected), `${JSON.stringify(expected)}; told ${JSON.stringify(own())}`, 1_000);
    }
  });

  it("leaves neither working nor waiting behind when it is killed (AC-009)", async () => {
    for (const state of ["working", "blocked"]) {
      const t = await terminal();
      const program = reporter(`received-${state}`, [`state=${state}`, "kill", "unused"]);
      t.type(`${JSON.stringify(process.execPath)} ${program.args.map((arg) => JSON.stringify(arg)).join(" ")}\n`);
      await waitUntil(() => t.printed().includes("armed"), 20_000, "the answer to the program");
      t.type("\r");
      await until(t.client, state === "working" ? "working" : "waiting");
      t.type("\r");
      await until(t.client, "none");
      expect(told(t.client)).not.toContain("finished");
    }
  });

  it("changes nothing by hostile reports and words, answers questions within the limit, keeps no text and disturbs no other terminal (SC-006, AC-020, AC-021)", async () => {
    let failing = false;
    const system = createSystemForeground(1_000, 1024 * 1024);
    const t = await terminal({ foreground: { processes: (ttys) => (failing ? Promise.resolve(undefined) : system.processes(ttys)) } });
    t.client.send({ type: "create", cols: 80, rows: 24 });
    await t.client.waitFor((client) => client.of("create-result").length === 2, "the second terminal");
    const other = t.registry.get(t.client.of("create-result")[1]!["id"] as string)!;
    let elsewhere = "";
    other.onOutput((chunk) => void (elsewhere += chunk.toString("utf8")));

    const marked = Buffer.from("MARKED-TEXT-OF-A-REPORT").toString("base64");
    writeFileSync(
      harness.stateFile("hostile.mjs"),
      `
      import { writeFileSync } from "node:fs";
      const osc = (body) => "\\x1b]7501;" + body + "\\x1b\\\\";
      let got = "";
      process.stdin.setRawMode(true);
      process.stdin.on("data", (data) => void (got += data.toString("latin1")));
      const bad = ["", "state", "state=busy", "state=working:id=a//b", "state=working:msg=ab=c", "state=working:msg=YQpi", "state=working:x=" + "a".repeat(9000), "state=working:" + "k".repeat(17) + "=1"];
      process.stdout.write(bad.map(osc).join("") + "\\x1b]7501;state=working\\x18");
      process.stdout.write("Waiting for permission\\r\\nDone\\r\\n\\x1b]9;4;1;50\\x07\\r\\nWORDS-PRINTED\\r\\n");
      setTimeout(() => {
        process.stdout.write(osc("?").repeat(1000));
        process.stdout.write(osc("state=idle:msg=${marked}:title=${marked}").repeat(100000) + "\\r\\nFLOOD-PRINTED\\r\\n");
      }, 1500);
      setTimeout(() => {
        writeFileSync(${JSON.stringify(harness.stateFile("answers"))}, String(got.split("question,auth").length - 1));
        process.stdout.write(osc("state=working:msg=${marked}") + "\\r\\nLAST-PRINTED\\r\\n");
      }, 6000);
      setTimeout(() => process.exit(0), 12000);
      `,
    );
    t.type(`${JSON.stringify(process.execPath)} ${JSON.stringify(harness.stateFile("hostile.mjs"))}\n`);
    await waitUntil(() => t.printed().includes("\r\nWORDS-PRINTED"), 20_000, "the words");
    await pause(1_200);
    expect(told(t.client)).toEqual([]);
    other.write("echo st''ill\n");
    await waitUntil(() => elsewhere.includes("still\r\n"), 5_000, "the other terminal");
    await waitUntil(() => t.printed().includes("\r\nLAST-PRINTED"), 30_000, "the last report");
    await until(t.client, "working", 2_000);
    const answers = Number(readFileSync(harness.stateFile("answers"), "utf8"));
    expect(answers).toBeGreaterThanOrEqual(8);
    expect(answers).toBeLessThanOrEqual(8 + 4 * 8);
    expect(JSON.stringify(t.client.of("terminal-activity"))).not.toContain(marked);
    expect(JSON.stringify(t.client.of("terminal-activity"))).not.toContain("MARKED");

    // without the system's answer there is no state, and the terminal works
    failing = true;
    await until(t.client, "none", 5_000);
    other.write("echo af''ter\n");
    await waitUntil(() => elsewhere.includes("after\r\n"), 5_000, "the other terminal still works");
  });
});

describe("suspended work, a pager and a finished terminal that was seen, in a real shell", () => {
  it("goes working, none, working, finished, shows nothing new around a pager, and ends green only by the word that it was seen (SC-003, AC-014, AC-019)", async () => {
    const t = await terminal();
    const second = await authenticated(t.instance, t.browser.cookie, t.capability);
    const seenBy = (client: TerminalClient) => client.of("terminal-activity").at(-1)?.["activity"] as Json | null | undefined;
    t.type("sleep 9\n");
    await until(t.client, "working");
    t.type("\x1a");
    await until(t.client, "none");
    await pause(1_000);
    t.type("fg\n");
    await until(t.client, "working");
    await until(t.client, "finished");
    expect(told(t.client).filter((word) => word !== "working, still")).toEqual(["working", "none", "working", "finished"]);
    await second.waitFor(() => seenBy(second)?.["state"] === "finished", "finished in the second page");

    const count = told(t.client).length;
    writeFileSync(harness.stateFile("pager.txt"), "one\n");
    t.type(`less ${JSON.stringify(harness.stateFile("pager.txt"))}\n`);
    await pause(3_000);
    t.type("q");
    await pause(1_500);
    expect(told(t.client)).toHaveLength(count);

    // an older number ends nothing; the right one, from the other page, ends it in both
    const number = seenBy(second)!["id"] as number;
    second.send({ type: "activity-seen", session: t.id, id: number + 1 });
    await pause(500);
    expect(told(t.client)).toHaveLength(count);
    const before = t.printed();
    second.send({ type: "activity-seen", session: t.id, id: number });
    await until(t.client, "none", 1_000);
    await second.waitFor(() => seenBy(second) === null, "none in the second page", 1_000);
    expect(t.printed()).toBe(before);
    const third = await authenticated(t.instance, t.browser.cookie, t.capability);
    await pause(300);
    expect(third.of("terminal-activity")).toEqual([]);
  });
});

describe("a terminal whose own process ends while its work is shown", () => {
  it("has finished, with the failure, after its last report was read, and is green until seen (FR-017, AC-017)", async () => {
    const t = await terminal();
    // the shell is replaced, so that the terminal's process is the one that reports and ends
    t.type(`exec /bin/sh -c 'printf "\\033]7501;state=working\\007"; sleep 2; exit 1'\n`);
    await until(t.client, "working");
    await until(t.client, "finished");
    const last = t.client.of("terminal-activity").at(-1)?.["activity"] as Json;
    expect(last).toMatchObject({ state: "finished", failed: true });
    await pause(500);
    const later = await authenticated(t.instance, t.browser.cookie, t.capability);
    await later.waitFor(() => later.of("terminal-activity").length === 1, "the state in a page that connects");
    expect(later.of("terminal-activity")[0]).toMatchObject({ there: true, activity: { state: "finished" } });
    later.send({ type: "activity-seen", session: t.id, id: last["id"] as number });
    await until(t.client, "none", 2_000);

    // a report written immediately before the end still counts
    const second = await terminal();
    second.type(`exec /bin/sh -c 'printf "\\033]7501;state=error\\007"; exit 0'\n`);
    await until(second.client, "finished");
    expect(second.client.of("terminal-activity").at(-1)?.["activity"]).toMatchObject({ state: "finished", failed: true });
  });
});

describe("a program that asks what the terminal is right after it asks about reports", () => {
  it("gets the answer about reports first, although a page answers the other question as soon as it sees it", async () => {
    const t = await terminal();
    const received = harness.stateFile("order");
    writeFileSync(
      harness.stateFile("ask.mjs"),
      `import { writeFileSync } from "node:fs";
      let got = "";
      process.stdin.setRawMode(true);
      process.stdin.on("data", (chunk) => {
        got += chunk.toString("latin1");
        if (got.includes("question,auth") && got.includes("DEVICE")) {
          writeFileSync(${JSON.stringify(received)}, got);
          process.exit(0);
        }
      });
      process.stdout.write("\\x1b]7501;?\\x07\\x1b[c");
      `,
    );
    // what a page's emulator does: it answers the second question the moment the output reaches it
    let answered = false;
    t.session.onOutput((chunk) => {
      if (answered || !chunk.toString("latin1").includes("\x1b[c")) return;
      answered = true;
      t.session.write("DEVICE");
    });
    t.type(`${JSON.stringify(process.execPath)} ${JSON.stringify(harness.stateFile("ask.mjs"))}\n`);
    await waitUntil(() => existsSync(received), 20_000, "both answers");
    expect(readFileSync(received, "latin1")).toBe("\x1b]7501;?:states=idle,working,done,blocked,error:kinds=permission,question,auth\x1b\\DEVICE");
  });
});

