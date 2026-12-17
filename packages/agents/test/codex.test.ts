import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import type { InstallableResource } from "@rdd-toolkit/core";
import { describe, expect, it } from "vitest";
import { agentIntegrationSources, describeInvocation, describeSessionInvocation, findAgentAdapter, startAgentSession } from "../src/index.js";
import type { AgentAdapter, CommandLocation } from "../src/index.js";
import { tempDir } from "./mocks.js";

// Story v3/002, tasks 1.3, 4.2 and 4.5: the OpenAI Codex adapter: it installs the distributed skills where Codex discovers them, sends
// a methodology command by naming the project's Skill file, and refuses where that file cannot be named. No Codex is run here: what
// Codex does with these arguments is evidence of the recorded real-agent experiments only.

const adapter = findAgentAdapter("codex") as AgentAdapter;

async function distributed(): Promise<InstallableResource[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

const skill = (path: string): InstallableResource => ({ path, kind: "skill", bytes: new TextEncoder().encode(path) });

describe("the codex adapter: identity and contribution (FR-001, FR-002)", () => {
  it("is OpenAI Codex, started as `codex`, and declares where Codex discovers skills", () => {
    expect([adapter.id, adapter.displayName, adapter.executable, adapter.skillsRoot]).toEqual(["codex", "OpenAI Codex", "codex", ".agents/skills"]);
    expect(agentIntegrationSources(["codex"])[0]?.skillsRoot).toBe(".agents/skills");
    expect(agentIntegrationSources(["claude-code"])[0]?.skillsRoot).toBeUndefined();
  });

  it("contributes every distributed skill, byte for byte, at .agents/skills/<name>/SKILL.md, and nothing else", async () => {
    const resources = await distributed();
    const skills = resources.filter((r) => r.kind === "skill");
    expect(skills.length).toBeGreaterThan(0);
    const contribution = adapter.contribute(resources);
    const expected = skills.map((r) => ({ path: `.agents/skills/${r.path.split("/").at(-2) ?? ""}/SKILL.md`, kind: "skill", content: new Uint8Array(r.bytes) }));
    expect(contribution.files).toEqual(expected.sort((a, b) => (a.path < b.path ? -1 : 1)));
    expect(contribution.directories).toEqual([".agents", ".agents/skills", ...contribution.files.map((f) => f.path.slice(0, f.path.lastIndexOf("/")))].sort());
  });

  it("installs no pointer file and nothing in Codex's own project folder", async () => {
    const paths = adapter.contribute(await distributed()).files.map((f) => f.path);
    for (const path of paths) expect(path).toMatch(/^\.agents\/skills\/[^/]+\/SKILL\.md$/);
    expect(adapter.admits).toBeUndefined();
    expect(adapter.unmanagedNote).toBeUndefined();
  });

  it("takes the skills from the resource kinds, never from a list of names", () => {
    expect(adapter.contribute([skill("anywhere/skills/brand-new/SKILL.md"), { path: "OTHER.md", kind: "governing", bytes: new Uint8Array() }]).files.map((f) => f.path)).toEqual([".agents/skills/brand-new/SKILL.md"]);
  });

  it.each(["skills/SKILL.md", "x/skills/a/OTHER.md", "x/skills/a/b/SKILL.md", "x/commands/a/SKILL.md"])("refuses a skill resource it cannot place: %s", (path) => {
    expect(() => adapter.contribute([skill(path)])).toThrow(/the codex integration cannot install methodology resource/);
  });

  it("refuses two skills that would land on one name, including by letter case", () => {
    expect(() => adapter.contribute([skill("a/skills/same/SKILL.md"), skill("b/skills/Same/SKILL.md")])).toThrow(/another skill has the same name/);
  });
});

const COMMANDS = ["rdd-specify", "rdd-plan", "rdd-sandbox", "rdd-tasks", "rdd-implement", "rdd-reconcile", "rdd-fix", "rdd-register-version", "rdd-release-version"];
const at = (root: string, command = "rdd-plan"): CommandLocation => ({ root, skillPath: `.agents/skills/${command}/SKILL.md` });
const compose = (root: string, text: string, command = "rdd-plan"): string | undefined => adapter.invocation.commandPrompt?.(command, text, at(root, command));
const limitation = (root: string): string | undefined => adapter.invocation.commandLimitation?.("rdd-plan", at(root));

/** The path Codex 0.178.0 takes from a linked mention, as its source reads it: what follows `](` up to the first `)`, trimmed. */
function pathCodexReads(prompt: string): string {
  const start = prompt.indexOf("](") + 2;
  return prompt.slice(start, prompt.indexOf(")", start)).trim();
}

describe("the codex adapter: what it declares", () => {
  it("sends a command and declares no conversation identity, so nothing is ever resumed (FR-019)", () => {
    const { commandPrompt, commandLimitation, sessionIdentity } = adapter.invocation;
    expect([typeof commandPrompt, typeof commandLimitation]).toEqual(["function", "function"]);
    expect(sessionIdentity).toBeUndefined();
    expect(describeSessionInvocation(adapter, { prompt: "x y", identity: { mode: "resume", id: "11111111-2222-4333-8444-555555555555" } })).toBeUndefined();
  });

  it("changes a running session through Codex's own menu, and says which key saves nothing (FR-018)", () => {
    expect(adapter.invocation.effortChange).toEqual({
      prompt: "/model",
      hint: "Press Enter to open Codex's menu, choose a model and a level, then press s to keep them to this session. Pressing Enter there saves them as your default.",
    });
  });
});

describe("the codex adapter: every Codex is started without the shared background server (D15)", () => {
  it("with no prompt", () => {
    expect(describeInvocation(adapter)).toEqual({ executable: "codex", arguments: ["--no-daemon"] });
  });

  it("with a prompt typed by hand", () => {
    expect(describeInvocation(adapter, "hello  there")).toEqual({ executable: "codex", arguments: ["--no-daemon", "--", "hello  there"] });
  });

  it.each(COMMANDS)("with %s sent as a command", (command) => {
    const prompt = compose("/Users/me/app", "focus", command) ?? "";
    expect(describeSessionInvocation(adapter, { prompt })).toEqual({ executable: "codex", arguments: ["--no-daemon", "--", prompt] });
  });

  it.each([
    [{ effort: "high" }, ["-c", "model_reasoning_effort=high"]],
    [{ modelId: "gpt-6-luna" }, ["--model=gpt-6-luna"]],
    [{ effort: "low", modelId: "gpt-6-luna" }, ["-c", "model_reasoning_effort=low", "--model=gpt-6-luna"]],
  ])("with %j", (choices, selected) => {
    expect(describeSessionInvocation(adapter, { prompt: "x y", ...choices })).toEqual({ executable: "codex", arguments: ["--no-daemon", ...selected, "--", "x y"] });
  });
});

describe("the codex adapter: model and effort for one session (FR-017, AC-018)", () => {
  const session = (choices: { effort?: string; model?: string; modelId?: string }) => describeSessionInvocation(adapter, { prompt: "x y", ...choices });

  it("declares exactly the five levels, and no list of models", () => {
    expect(adapter.invocation.sessionChoices?.models).toEqual([]);
    expect(adapter.invocation.sessionChoices?.efforts.map(({ id, label }) => [id, label])).toEqual([["low", "low"], ["medium", "medium"], ["high", "high"], ["xhigh", "extra high"], ["max", "max"]]);
  });

  it.each(["low", "medium", "high", "xhigh", "max"])("effort %s is exactly -c model_reasoning_effort=%s", (effort) => {
    expect(session({ effort })?.arguments).toEqual(["--no-daemon", "-c", `model_reasoning_effort=${effort}`, "--", "x y"]);
  });

  it.each(["ludicrous", "ultra", "persistent", "", "high;rm", "HIGH"])("effort %j is outside the set and composes nothing", (effort) => {
    expect(session({ effort })).toBeUndefined();
  });

  it("the default for both passes no model argument and no override", () => {
    expect(session({})?.arguments).toEqual(["--no-daemon", "--", "x y"]);
  });

  it.each(["gpt-6-luna", "gpt-6.1-terra", "o4", "vendor/model-1", "model_2:latest", "a".repeat(256)])("a typed id is one argument value: %s", (modelId) => {
    expect(session({ modelId })?.arguments).toEqual(["--no-daemon", `--model=${modelId}`, "--", "x y"]);
  });

  it.each(["--yolo", "-m", "", "two words", "a;b", "$(x)", "a=b", "a\nb", "a".repeat(257), "модель"])("a typed id %j is refused", (modelId) => {
    expect(session({ modelId })).toBeUndefined();
  });

  it("a declared model cannot be asked for: there is none", () => {
    expect(session({ model: "gpt-6-luna" })).toBeUndefined();
  });

  it("no argument of any session sets approvals, sandboxing, trust, credentials, a profile or a provider (AC-026)", () => {
    for (const effort of [undefined, "low", "max"]) {
      for (const modelId of [undefined, "gpt-6-luna"]) {
        const args = describeSessionInvocation(adapter, { prompt: "x y", ...(effort === undefined ? {} : { effort }), ...(modelId === undefined ? {} : { modelId }) })?.arguments ?? [];
        const beforePrompt = args.slice(0, args.indexOf("--"));
        for (const argument of beforePrompt) expect(argument).toMatch(/^(--no-daemon|-c|model_reasoning_effort=(low|medium|high|xhigh|max)|--model=[A-Za-z0-9._:/-]+)$/);
      }
    }
  });
});

describe("the codex adapter: a methodology command names the project's Skill by path (FR-012, D12)", () => {
  it.each(COMMANDS)("%s", (command) => {
    expect(compose("/Users/me/app", "focus", command)).toBe(`[$${command}](/Users/me/app/.agents/skills/${command}/SKILL.md) focus`);
  });

  it("is the reference alone when there is no text", () => {
    expect(compose("/Users/me/app", "")).toBe("[$rdd-plan](/Users/me/app/.agents/skills/rdd-plan/SKILL.md)");
  });

  it.each(["keep  two spaces", " leading and trailing ", "two\nlines", "a $rdd-implement mention", "closing ) parens ( and [brackets](here)", "`code` and \"quotes\" and 'more'", "ünïcode ✓", "--looks-like-a-flag"])("carries the text exactly as written: %j", (text) => {
    expect(compose("/Users/me/app", text)).toBe(`[$rdd-plan](/Users/me/app/.agents/skills/rdd-plan/SKILL.md) ${text}`);
  });

  it("has no plain-name form: without a location nothing is composed", () => {
    expect(adapter.invocation.commandPrompt?.("rdd-plan", "focus")).toBeUndefined();
  });

  it.each(["", "focus", "$rdd-plan"])("never produces a command that begins with a plain mention: %j", (text) => {
    expect(compose("/Users/me/app", text)).toMatch(/^\[\$rdd-plan\]\(\//);
  });

  it("produces a prompt that the adapter itself does not refuse, whatever the text", () => {
    for (const text of ["", "resume", "-x", "--yolo"]) expect(adapter.invocation.refusePrompt(compose("/Users/me/app", text) ?? "")).toBeUndefined();
  });

  it("handles a project at the filesystem root without doubling the separator", () => {
    expect(compose("/", "x")).toBe("[$rdd-plan](/.agents/skills/rdd-plan/SKILL.md) x");
  });
});

describe("the codex adapter: paths it can name (D14)", () => {
  it.each([
    "/Users/me/plain",
    "/Users/me/My App",
    "/Users/me/two  spaces",
    "/Users/me/app (unclosed",
    "/Users/me/app [v2]",
    "/Users/me/app {beta}",
    "/Users/me/#1 app",
    "/Users/me/100% done",
    "/Users/me/app%20name",
    "/Users/me/why?",
    "/Users/me/R&D",
    "/Users/me/$HOME-app",
    "/Users/me/$rdd-implement",
    "/Users/me/it's \"quoted\"",
    "/Users/me/back`tick",
    "/Users/me/a:b;c,d",
    "/Users/me/<angle>",
    "/Users/me/café",
    "/Users/me/проект",
    "/Users/me/プロジェクト",
    "/Users/me/🚀 app",
    "/Users/me/~tilde+plus=equals@at!",
  ])("%s", (root) => {
    expect(limitation(root)).toBeUndefined();
    const prompt = compose(root, "focus") ?? "";
    expect(prompt).toBe(`[$rdd-plan](${root}/.agents/skills/rdd-plan/SKILL.md) focus`);
    // And what Codex would read back out of it is exactly the Skill file.
    expect(pathCodexReads(prompt)).toBe(`${root}/.agents/skills/rdd-plan/SKILL.md`);
  });
});

describe("the codex adapter: paths it refuses, failing closed (D14)", () => {
  const character = (code: number): string => String.fromCharCode(code);
  const refused: Array<[string, string, string]> = [
    ["a copy made by Finder", "/Users/me/My App (copy)", "a closing parenthesis"],
    ["a numbered duplicate", "/Users/me/project (1)", "a closing parenthesis"],
    ["a parenthesis in a parent folder", "/Users/me/work (old)/app", "a closing parenthesis"],
    ["a lone closing parenthesis", "/Users/me/a)b", "a closing parenthesis"],
    ["a backslash", `/Users/me/a${character(92)}b`, "a backslash"],
    ["a line feed", `/Users/me/a${character(10)}b`, "a line break or another control character"],
    ["a carriage return", `/Users/me/a${character(13)}b`, "a line break or another control character"],
    ["a tab", `/Users/me/a${character(9)}b`, "a line break or another control character"],
    ["a delete character", `/Users/me/a${character(127)}b`, "a line break or another control character"],
    ["a line separator", `/Users/me/a${character(0x2028)}b`, "a line break or another control character"],
    ["a replacement character", `/Users/me/a${character(0xfffd)}b`, "characters that are not valid text"],
    ["a lone surrogate", `/Users/me/a${character(0xd800)}b`, "characters that are not valid text"],
  ];

  it.each(refused)("%s", (_label, root, what) => {
    expect(limitation(root)).toContain(`the project's path contains ${what}`);
    expect(compose(root, "focus")).toBeUndefined();
    expect(compose(root, "")).toBeUndefined();
  });

  it("explains it, says the rest keeps working and offers renaming as one possible workaround, without repeating the path", () => {
    expect(limitation("/Users/me/My App (copy)")).toBe(
      'Studio can\'t send commands to OpenAI Codex in this project: the project\'s path contains a closing parenthesis ")", and Codex can\'t open a Skill by a path with it. Everything else in this project keeps working. One possible workaround is renaming the folder so that its path does not contain it.',
    );
    for (const [, root] of refused) expect(limitation(root)).not.toContain("/Users/me");
  });

  it("refuses a root that is not absolute", () => {
    expect(limitation("relative/app")).toContain("not an absolute path");
    expect(compose("relative/app", "focus")).toBeUndefined();
  });

  it.each([".agents/skills/rdd-implement/SKILL.md", ".claude/skills/rdd-plan/SKILL.md", ".agents/skills/rdd-plan/OTHER.md", "../rdd-plan/SKILL.md"])("refuses a recorded Skill path that is not this command's own project Skill: %s", (skillPath) => {
    const location = { root: "/Users/me/app", skillPath };
    expect(adapter.invocation.commandLimitation?.("rdd-plan", location)).toContain("its Skill is not recorded where Codex looks for this project's Skills");
    expect(adapter.invocation.commandPrompt?.("rdd-plan", "focus", location)).toBeUndefined();
  });
});

describe("the codex adapter: a prompt typed by hand (FR-011, AC-012)", () => {
  it.each(["resume", "login", "exec", "app-server", "e", "hello"])("refuses the single lowercase word %j", (prompt) => {
    expect(adapter.invocation.refusePrompt(prompt)).toMatch(/single lowercase word is refused to protect against Codex subcommand dispatch/);
    expect(describeSessionInvocation(adapter, { prompt })).toBeUndefined();
  });

  it.each(["-", "-m", "--yolo", "--help me"])("refuses %j, which begins like an option", (prompt) => {
    expect(adapter.invocation.refusePrompt(prompt)).toMatch(/so that it can never be read as a Codex option/);
  });

  it.each(["hello there", "Resume", "resume please", "$rdd-plan", "/status", "  -x"])("passes %j", (prompt) => {
    expect(adapter.invocation.refusePrompt(prompt)).toBeUndefined();
  });

  it("is refused as a usage error before anything is read, looked up or started", async () => {
    const result = await startAgentSession({ root: tempDir(), id: "codex", prompt: "resume", searchPath: tempDir() });
    expect(result).toEqual({ status: "usage", message: adapter.invocation.refusePrompt("resume") });
  });
});

describe("the codex adapter: what the user is told before sending (D13, A9)", () => {
  const notice = (text: string): string | undefined => adapter.invocation.commandNotice?.("rdd-plan", text);

  it.each(["", "focus on the export", "costs $5", "look in $HOME/notes and $PATH", "a lone $ sign"])("says nothing about mentions for %j", (text) => {
    expect(notice(text)).toBeUndefined();
  });

  it.each<[string, string]>([
    ["keep $rdd-implement easy later", "Your text mentions $rdd-implement. Codex may load that Skill as well. Your text is sent as it is."],
    ["$rdd-tasks then `$rdd-fix`", "Your text mentions $rdd-tasks and $rdd-fix. Codex may load those Skills as well. Your text is sent as it is."],
    ["$a-one, $b-two, $c-three", "Your text mentions $a-one, $b-two and $c-three. Codex may load those Skills as well. Your text is sent as it is."],
    ["$a $b $c $d $e", "Your text mentions $a, $b, $c and 2 more. Codex may load those Skills as well. Your text is sent as it is."],
    ["$rdd-fix and again $rdd-fix", "Your text mentions $rdd-fix. Codex may load that Skill as well. Your text is sent as it is."],
    ["see [$mine](/tmp/x/SKILL.md)", "Your text mentions $mine. Codex may load that Skill as well. Your text is sent as it is."],
  ])("names what %j mentions", (text, expected) => {
    expect(notice(text)).toBe(expected);
  });

  it("carries the approved line about a folder Codex has marked untrusted", () => {
    const [open, close, apostrophe] = [0x201c, 0x201d, 0x2019].map((code) => String.fromCharCode(code)) as [string, string, string];
    expect(adapter.invocation.sendNotice).toBe(`If Codex offers to ${open}Open restricted${close}, it won${apostrophe}t load this project${apostrophe}s agent instructions, so the command would run without your project${apostrophe}s rules.`);
  });
});
