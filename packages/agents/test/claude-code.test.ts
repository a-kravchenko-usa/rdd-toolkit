import { describe, expect, it } from "vitest";
import { RddFailure, isRddFailure, listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import type { InstallableResource } from "@rdd-toolkit/core";
import { describeInvocation, describeSessionInvocation, findAgentAdapter } from "../src/index.js";

const adapter = findAgentAdapter("claude-code");
if (adapter === undefined) throw new Error("claude-code is not registered");

async function distributed(): Promise<InstallableResource[]> {
  const listed = await listMethodologyResources();
  return Promise.all(listed.map(async (r) => ({ path: r.path, kind: r.kind, bytes: await readMethodologyResource(r.path) })));
}

/** Every directory on the way to `path`, outermost first. */
const ancestors = (path: string): string[] => path.split("/").slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join("/"));

describe("the Claude Code contribution (FR-012, FR-013, AC-008, AC-009)", () => {
  it("installs exactly the distributed skill resources, byte-identical at their logical paths with kind skill", async () => {
    const resources = await distributed();
    const skills = resources.filter((r) => r.kind === "skill");
    expect(skills.length).toBeGreaterThan(0);
    const contribution = adapter.contribute(resources);
    const installed = contribution.files.filter((f) => f.kind === "skill");
    expect(installed.map((f) => f.path)).toEqual(skills.map((s) => s.path).sort());
    for (const file of installed) {
      const source = skills.find((s) => s.path === file.path);
      expect(Buffer.from(file.content).equals(Buffer.from(source?.bytes ?? new Uint8Array())), file.path).toBe(true);
    }
  });

  it("creates the directories its files need, and no others", async () => {
    const resources = await distributed();
    const contribution = adapter.contribute(resources);
    const needed = new Set<string>();
    for (const skill of resources.filter((r) => r.kind === "skill")) for (const directory of ancestors(skill.path)) needed.add(directory);
    expect([...contribution.directories].sort()).toEqual([...needed].sort());
    expect(contribution.directories.length).toBeGreaterThanOrEqual(3);
  });

  it("adds the pointer: CLAUDE.md with exactly the 84 approved bytes (four LF-terminated imports), kind template", async () => {
    const contribution = adapter.contribute(await distributed());
    const pointer = contribution.files.find((f) => f.path === "CLAUDE.md");
    expect(pointer?.kind).toBe("template");
    expect(Buffer.from(pointer?.content ?? new Uint8Array()).toString("hex")).toBe("404147454e54532e6d640a40444556454c4f504d454e545f4d4554484f444f4c4f47592e6d640a4050524f445543545f4d4554484f444f4c4f47592e6d640a40544553545f4d4554484f444f4c4f47592e6d640a");
    expect(pointer?.content.length).toBe(84);
    expect(contribution.files.filter((f) => f.path === "CLAUDE.md")).toHaveLength(1);
  });

  it("installs nothing of another kind and sorts its files by path", async () => {
    const contribution = adapter.contribute(await distributed());
    expect(new Set(contribution.files.map((f) => f.kind))).toEqual(new Set(["skill", "template"]));
    expect(contribution.files.map((f) => f.path)).toEqual([...contribution.files.map((f) => f.path)].sort());
  });

  it("gives its own copy of the bytes: changing the contribution never changes the input", async () => {
    const resources = await distributed();
    const before = Buffer.from(resources.find((r) => r.kind === "skill")?.bytes ?? new Uint8Array());
    for (const file of adapter.contribute(resources).files) file.content.fill(0);
    expect(Buffer.from(resources.find((r) => r.kind === "skill")?.bytes ?? new Uint8Array()).equals(before)).toBe(true);
  });

  it("fails a skill outside its layout, naming the resource and the integration, before returning anything", async () => {
    const resources = await distributed();
    const offLayout: InstallableResource = { path: ".agent/skills/one/SKILL.md", kind: "skill", bytes: new Uint8Array([1]) };
    for (const bad of [offLayout, { ...offLayout, path: "elsewhere/rdd-x/SKILL.md" }]) {
      let thrown: unknown;
      try {
        adapter.contribute([...resources, bad]);
      } catch (error) {
        thrown = error;
      }
      expect(isRddFailure(thrown)).toBe(true);
      expect((thrown as RddFailure).category).toBe("operational");
      expect((thrown as RddFailure).message).toContain(`the claude-code integration cannot install methodology resource ${JSON.stringify(bad.path)}`);
    }
    // A skill with the right folder but a deeper or different file name does not fit either.
    const skills = resources.filter((r) => r.kind === "skill");
    const first = skills[0]?.path ?? "";
    for (const path of [first.replace(/SKILL\.md$/, "OTHER.md"), `${first.replace(/\/SKILL\.md$/, "")}/deeper/SKILL.md`]) {
      expect(() => adapter.contribute([{ path, kind: "skill", bytes: new Uint8Array() }])).toThrow(/cannot install methodology resource/);
    }
  });

  it("ignores resources of other kinds", async () => {
    const resources = await distributed();
    const others = resources.filter((r) => r.kind !== "skill");
    expect(others.length).toBeGreaterThan(0);
    const contribution = adapter.contribute(others);
    expect(contribution.files.map((f) => f.path)).toEqual(["CLAUDE.md"]);
  });
});

describe("the Claude Code invocation description (FR-017, AC-013)", () => {
  it("starts `claude` with no arguments, and with a prompt as one argument after --", () => {
    expect(describeInvocation(adapter)).toEqual({ executable: "claude", arguments: [] });
    expect(describeInvocation(adapter, "hello world")).toEqual({ executable: "claude", arguments: ["--", "hello world"] });
  });

  it("is pure data: equal across calls, JSON-serializable, no shell string, nothing changes the adapter", () => {
    const first = describeInvocation(adapter, "x y");
    const second = describeInvocation(adapter, "x y");
    expect(first).toEqual(second);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
    for (const argument of first.arguments) expect(typeof argument).toBe("string");
    expect(adapter.invocation.fixedArguments).toEqual([]);
    expect(adapter.invocation.promptPrefix).toEqual(["--"]);
    expect(first.executable).not.toMatch(/\s/);
  });

  it("writes a methodology command with text as /<command> <text>, and without text as /<command>", () => {
    expect(adapter.invocation.commandPrompt?.("rdd-specify", "Add a login page")).toBe("/rdd-specify Add a login page");
    expect(adapter.invocation.commandPrompt?.("rdd-plan", "")).toBe("/rdd-plan");
    expect(adapter.invocation.commandPrompt?.("rdd-specify", " spaced  text ")).toBe("/rdd-specify  spaced  text ");
  });
});

describe("the prompt refusal rule (FR-020, AC-016, D-4)", () => {
  it("refuses a prompt that is a single lowercase word, with a fixed reason that never repeats the prompt", () => {
    const words = ["update", "help", "hello", "a", "mcp", "auto-mode", "setup-token", "x1", "doctor", "install", "plugins", "a-b-c", "word9"];
    const reasons = new Set<string>();
    for (const word of words) {
      const reason = adapter.invocation.refusePrompt(word);
      expect(reason, word).toMatch(/^the prompt cannot be passed to Claude Code: a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch$/);
      if (word.length > 2) expect(reason, word).not.toContain(word);
      reasons.add(reason ?? "");
    }
    expect(reasons.size).toBe(1);
  });

  it("accepts every prompt that is not a single lowercase word, including every methodology command form", () => {
    const accepted = [
      "Hello",
      "hello world",
      "/rdd-plan",
      "/rdd-specify Add a login page",
      "1abc",
      "-x",
      "--dangerously-skip-permissions",
      "-p",
      "-- x",
      "a_b",
      " hello",
      "hello ",
      "hello\n",
      "été",
      "update!",
      "; touch pwned",
      "$(touch pwned)",
      "UPDATE",
      "line one\nline two",
    ];
    for (const prompt of accepted) expect(adapter.invocation.refusePrompt(prompt), JSON.stringify(prompt)).toBeUndefined();
  });
});

describe("the unmanaged-file note (Story 005, FR-017, PD-3)", () => {
  it("answers only for the pointer path, with the approved text (PD-3), which has no final period because the report renderer adds it", () => {
    expect(adapter.unmanagedNote?.("CLAUDE.md")).toBe(
      "Your CLAUDE.md was preserved without changes. Ensure it includes the four required imports: @AGENTS.md, @DEVELOPMENT_METHODOLOGY.md, @PRODUCT_METHODOLOGY.md and @TEST_METHODOLOGY.md. You are responsible for ensuring Claude Code loads these files",
    );
  });

  it("answers undefined for every skill and for any path outside the contribution", async () => {
    const contribution = adapter.contribute(await distributed());
    for (const file of contribution.files.filter((f) => f.path !== "CLAUDE.md")) expect(adapter.unmanagedNote?.(file.path), file.path).toBeUndefined();
    for (const foreign of ["", "claude.md", "CLAUDE.md/", "AGENTS.md", ".claude", ".claude/skills/other/SKILL.md", "x/CLAUDE.md"]) {
      expect(adapter.unmanagedNote?.(foreign), foreign).toBeUndefined();
    }
  });

  it("is pure: the same answer every time, with no absolute path or machine data", () => {
    const first = adapter.unmanagedNote?.("CLAUDE.md");
    expect(adapter.unmanagedNote?.("CLAUDE.md")).toBe(first);
    expect(first).not.toMatch(/(^|[\s"'(])\/|~|[A-Za-z]:\\|\n/);
  });
});

describe("the update-admission rule of Claude Code (Story 007, plan PD-1)", () => {
  it("admits only the pointer, as a template", () => {
    expect(adapter.admits?.("CLAUDE.md", "template")).toBe(true);
    for (const [path, kind] of [
      ["CLAUDE.md", "skill"],
      ["CLAUDE.md", "governing"],
      ["claude.md", "template"],
      ["CLAUDE.MD", "template"],
      ["docs/CLAUDE.md", "template"],
      ["AGENTS.md", "template"],
      ["", "template"],
    ] as const) {
      expect(adapter.admits?.(path, kind), `${path} as ${kind}`).toBe(false);
    }
  });

  it("does not admit any file of its skills contribution: those are bundled resources and need no rule of the adapter's", async () => {
    const resources = await distributed();
    for (const skill of adapter.contribute(resources).files.filter((f) => f.kind === "skill")) {
      expect(adapter.admits?.(skill.path, "skill"), skill.path).toBe(false);
      expect(adapter.admits?.(skill.path, "template"), skill.path).toBe(false);
    }
  });
});

describe("the Claude Code session declarations (Story v2/010, VC-01)", () => {
  const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";
  const HOSTILE = ["/rdd-plan a; b && c", "/rdd-fix $(touch pwned)", "/rdd-fix `id`", `/rdd-fix "q" 'q'`, "-x", "--dangerously-skip-permissions", "/rdd-fix one\ntwo", "/rdd-fix été ✓"];

  it("declares exactly the approved models and efforts, each selected by its one flag with a declared value", () => {
    const choices = adapter.invocation.sessionChoices;
    expect(choices?.models.map((c) => [c.id, c.label, c.arguments])).toEqual([
      ["opus", "Opus", ["--model", "opus"]],
      ["sonnet", "Sonnet", ["--model", "sonnet"]],
      ["haiku", "Haiku", ["--model", "haiku"]],
    ]);
    expect(choices?.efforts.map((c) => [c.id, c.arguments])).toEqual(["low", "medium", "high", "max"].map((level) => [level, ["--effort", level]]));
    expect(adapter.invocation.sessionIdentity?.start(ID)).toEqual(["--session-id", ID]);
    expect(adapter.invocation.sessionIdentity?.resume(ID)).toEqual(["--resume", ID]);
    expect(adapter.invocation.fixedArguments).toEqual([]);
  });

  it("declares its rename (Story v3/007, FR-006): the slash command in print mode, resuming the session, and accepts only the agent's own confirmation of exactly that name", () => {
    const rename = adapter.invocation.sessionRename;
    expect(rename?.arguments(ID, "Spec: a name")).toEqual(["-p", "/rename Spec: a name", "--resume", ID]);
    // one argument, whatever the name holds: no shell is ever involved
    expect(rename?.arguments(ID, `-x "q" ; $(id) \`id\``)).toEqual(["-p", '/rename -x "q" ; $(id) `id`', "--resume", ID]);
    expect(rename?.confirmed("Session renamed to: Spec: a name\n", "Spec: a name")).toBe(true);
    expect(rename?.confirmed("warning\r\nSession renamed to: Spec: a name\r\n", "Spec: a name")).toBe(true);
    for (const output of ["", "Session renamed to: Spec: a nam", "Session renamed to: Spec: a name!", "Nothing was renamed", "x Session renamed to: Spec: a name"]) expect(rename?.confirmed(output, "Spec: a name"), output).toBe(false);
  });

  it("describes fixed, identity, choices, --, then the prompt as one argument, byte for byte", () => {
    for (const prompt of HOSTILE) {
      expect(describeSessionInvocation(adapter, { prompt, identity: { mode: "start", id: ID }, model: "opus", effort: "high" }), JSON.stringify(prompt)).toEqual({
        executable: "claude",
        arguments: ["--session-id", ID, "--model", "opus", "--effort", "high", "--", prompt],
      });
      expect(describeSessionInvocation(adapter, { prompt, identity: { mode: "resume", id: ID } })?.arguments).toEqual(["--resume", ID, "--", prompt]);
      expect(describeSessionInvocation(adapter, { prompt })?.arguments).toEqual(["--", prompt]);
    }
  });

  it("refuses an undeclared choice, a refused prompt, and an identity an adapter cannot give", () => {
    for (const request of [{ model: "fable" }, { model: "" }, { model: "--dangerously-skip-permissions" }, { effort: "xhigh" }, { effort: "opus" }, { model: "high" }]) {
      expect(describeSessionInvocation(adapter, { prompt: "/rdd-plan", ...request }), JSON.stringify(request)).toBeUndefined();
    }
    expect(describeSessionInvocation(adapter, { prompt: "update" })).toBeUndefined();
    const bare = { ...adapter, invocation: { ...adapter.invocation, sessionChoices: undefined, sessionIdentity: undefined } };
    expect(describeSessionInvocation(bare as never, { prompt: "/rdd-plan", identity: { mode: "start", id: ID } })).toBeUndefined();
    expect(describeSessionInvocation(bare as never, { prompt: "/rdd-plan", model: "opus" })).toBeUndefined();
    expect(describeSessionInvocation(bare as never, { prompt: "/rdd-plan" })?.arguments).toEqual(["--", "/rdd-plan"]);
  });
});
