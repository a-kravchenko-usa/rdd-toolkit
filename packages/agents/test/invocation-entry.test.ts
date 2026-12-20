import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runtimeClosure } from "../../core/test/support/runtime-closure.js";
import * as entry from "../src/invocation.js";
import { AGENT_ADAPTERS, AGENT_DESCRIPTORS, composeCommand, describeSessionInvocation, offeredAgent } from "../src/index.js";
import type { AgentDescriptor, AgentInvocation, CommandLocation } from "../src/index.js";

// Story v3/005, Slice 3 (D-4; plan-contracts §7.3; AC-036): the browser-safe `./invocation` entry, and the one composition that Studio's
// server and a presentation consumer share.

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = (name: string): string => path.join(packageRoot, "src", name);

describe("the runtime closure of ./invocation", () => {
  const closure = runtimeClosure(source("invocation.ts"));

  it("is exactly the six pure modules", () => {
    expect(closure.modules).toEqual(["claude-code-invocation.ts", "codex-invocation.ts", "command-contract.ts", "compose.ts", "descriptors.ts", "invocation.ts"].map(source));
  });

  it("reaches no node: module, no package, no workspace and no dynamic import", () => {
    expect(closure.external).toEqual([]);
    expect(closure.workspace).toEqual([]);
    expect(closure.dynamic).toEqual([]);
  });

  it("holds no detection, launch, session, contribution or file access", () => {
    for (const module of closure.modules) {
      const code = readFileSync(module, "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, "");
      for (const pattern of [/\bdetectAgents?\b/, /\bstartAgentSession\b/, /\bspawn\b/, /\bchild_process\b/, /\bcontribute\b/, /\bunmanagedNote\b/, /\badmits\b/, /\bprocess\s*\./, /\breadFile/, /\bfetch\s*\(/]) {
        expect(code, `${path.basename(module)} matches ${String(pattern)}`).not.toMatch(pattern);
      }
    }
  });

  it("exports the pure names and nothing operational", () => {
    expect(Object.keys(entry).sort()).toEqual(["AGENT_DESCRIPTORS", "COMMAND_IDS", "COMMAND_TARGETS", "DISPATCH_MESSAGE_BYTES", "TEXT_BYTES", "TYPED_MODEL", "composeCommand", "describeInvocation", "describeSessionInvocation", "isBlank", "isCommandId", "needsText", "offeredAgent", "textProblem", "utf8Bytes"]);
  });

  it.each([
    ["a node: import two modules away", 'export { read } from "./b.js";\n', 'import { readFileSync } from "node:fs";\nexport const read = readFileSync;\n', "external"],
    ["a package import", 'export { read } from "./b.js";\n', 'import { RddFailure } from "@rdd-toolkit/core";\nexport const read = RddFailure;\n', "external"],
    ["a dynamic import", 'export { read } from "./b.js";\n', 'export const read = () => import("./a.js");\n', "dynamic"],
  ] as const)("is reported by the same guard when it holds %s", (_name, a, b, kind) => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdd-invocation-guard-"));
    try {
      writeFileSync(path.join(directory, "a.ts"), a);
      writeFileSync(path.join(directory, "b.ts"), b);
      expect(runtimeClosure(path.join(directory, "a.ts"))[kind].length).toBeGreaterThan(0);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

describe("one implementation", () => {
  it("invokes each shipped adapter with its descriptor's own invocation", () => {
    expect(AGENT_DESCRIPTORS.map((d) => d.id)).toEqual(AGENT_ADAPTERS.map((a) => a.id));
    for (const [index, descriptor] of AGENT_DESCRIPTORS.entries()) {
      const adapter = AGENT_ADAPTERS[index];
      expect(adapter?.invocation).toBe(descriptor.invocation);
      expect(adapter?.displayName).toBe(descriptor.displayName);
      expect(Object.keys(descriptor).sort()).toEqual(["displayName", "id", "invocation"]);
    }
  });

  it("is what Studio's server composes and offers with, with no private copy left", () => {
    const server = readFileSync(path.resolve(packageRoot, "../../apps/studio/src/server/commands.ts"), "utf8");
    expect(server).toContain("composeCommand(adapter.invocation, command, text,");
    expect(server).toContain("offeredAgent(adapter, commands)");
    for (const copied of [/\bcommandNotice\b/, /\bsendNotice\b/, /\bcontinuationHint\b/, /"not-supported" \}/]) expect(server).not.toMatch(copied);
  });
});

const descriptor = (id: string): AgentDescriptor => AGENT_DESCRIPTORS.find((d) => d.id === id) as AgentDescriptor;
const claude = descriptor("claude-code");
const codex = descriptor("codex");
const at = (root: string, command = "rdd-plan"): CommandLocation => ({ root, skillPath: `.agents/skills/${command}/SKILL.md` });

describe("composeCommand", () => {
  it.each([
    ["", "/rdd-plan"],
    ["focus on tests", "/rdd-plan focus on tests"],
    ["line one\nline two", "/rdd-plan line one\nline two"],
    ["$foo -x", "/rdd-plan $foo -x"],
  ])("composes for Claude Code, with or without a location (%j)", (text, prompt) => {
    expect(composeCommand(claude.invocation, "rdd-plan", text, undefined)).toEqual({ outcome: "composed", prompt });
    expect(composeCommand(claude.invocation, "rdd-plan", text, at("/any"))).toEqual({ outcome: "composed", prompt });
  });

  it.each([
    ["", "[$rdd-plan](/p/.agents/skills/rdd-plan/SKILL.md)"],
    ["focus", "[$rdd-plan](/p/.agents/skills/rdd-plan/SKILL.md) focus"],
    ["--x", "[$rdd-plan](/p/.agents/skills/rdd-plan/SKILL.md) --x"],
  ])("composes for Codex with the Skill's location (%j)", (text, prompt) => {
    expect(composeCommand(codex.invocation, "rdd-plan", text, at("/p"))).toEqual({ outcome: "composed", prompt });
  });

  it("adds Codex's notice for a Skill mentioned in the text, after the prompt", () => {
    const result = composeCommand(codex.invocation, "rdd-plan", "use $other", at("/p"));
    expect(result).toEqual({ outcome: "composed", prompt: "[$rdd-plan](/p/.agents/skills/rdd-plan/SKILL.md) use $other", notice: "Your text mentions $other. Codex may load that Skill as well. Your text is sent as it is." });
    expect(Object.keys(result)).toEqual(["outcome", "prompt", "notice"]);
  });

  it.each([
    ["a closing parenthesis in the path", at("/pro)ject"), /closing parenthesis/],
    ["a backslash in the path", at("/pro\\ject"), /backslash/],
    ["a path that is not absolute", at("relative"), /not an absolute path/],
    ["a Skill recorded for another command", at("/p", "rdd-fix"), /not recorded where Codex looks/],
  ])("refuses for Codex with the agent's own words: %s", (_name, location, words) => {
    const result = composeCommand(codex.invocation, "rdd-plan", "focus", location);
    expect(result).toEqual({ outcome: "refused", reason: expect.stringMatching(words) as string });
    expect(result).toEqual({ outcome: "refused", reason: codex.invocation.commandLimitation?.("rdd-plan", location) });
  });

  it("refuses for Codex with no location, and substitutes no other text", () => {
    expect(composeCommand(codex.invocation, "rdd-plan", "focus", undefined)).toEqual({ outcome: "refused", reason: "command-unavailable" });
  });

  const bare: AgentInvocation = { fixedArguments: [], promptPrefix: [], refusePrompt: () => undefined };

  it("refuses for an agent that composes no commands, with its own reason or the fixed one", () => {
    expect(composeCommand(bare, "rdd-plan", "x", undefined)).toEqual({ outcome: "refused", reason: "prompt-refused" });
    expect(composeCommand({ ...bare, refusePrompt: (text) => `no: ${text}` }, "rdd-plan", "x", undefined)).toEqual({ outcome: "refused", reason: "no: x" });
  });

  it("refuses a composed prompt that the agent refuses, before any notice", () => {
    const invocation: AgentInvocation = { ...bare, commandPrompt: () => "composed", refusePrompt: (prompt) => `refused ${prompt}`, commandNotice: () => "never shown" };
    expect(composeCommand(invocation, "rdd-plan", "x", undefined)).toEqual({ outcome: "refused", reason: "refused composed" });
  });

  it("composes exactly what a session is then described with", () => {
    for (const adapter of AGENT_ADAPTERS) {
      const result = composeCommand(adapter.invocation, "rdd-plan", "focus", at("/p"));
      if (result.outcome !== "composed") throw new Error(adapter.id);
      expect(describeSessionInvocation(adapter, { prompt: result.prompt })?.arguments.at(-1)).toBe(result.prompt);
    }
  });
});

describe("offeredAgent", () => {
  const ids = ["rdd-plan", "rdd-fix"] as const;
  const installed = (root: string): { id: (typeof ids)[number]; location: CommandLocation }[] => ids.map((id) => ({ id, location: at(root, id) }));

  it("tells Claude Code's declarations, without any argument of the agent's", () => {
    const offered = offeredAgent(claude, installed("/p"));
    expect(offered).toEqual({
      id: "claude-code",
      displayName: "Claude Code",
      commands: [
        { id: "rdd-plan", available: true },
        { id: "rdd-fix", available: true },
      ],
      choices: {
        models: [
          { id: "opus", label: "Opus" },
          { id: "sonnet", label: "Sonnet" },
          { id: "haiku", label: "Haiku" },
        ],
        efforts: ["low", "medium", "high", "max"].map((id) => ({ id, label: id })),
      },
      effortChange: { prompt: "/effort", hint: "Press Enter to open Claude Code's picker, choose a level, then press s to keep it to this session." },
      // Story v3/007: the adapter declares a rename of its own sessions (an added field; nothing removed or relaxed)
      canRename: true,
    });
    expect(Object.keys(offered)).toEqual(["id", "displayName", "commands", "choices", "effortChange", "canRename"]);
  });

  it("tells Codex's declarations: a typed model, its efforts, the continuation hint and the send notice", () => {
    const offered = offeredAgent(codex, installed("/p"));
    expect(Object.keys(offered)).toEqual(["id", "displayName", "commands", "choices", "modelInput", "effortChange", "continuationHint", "notice"]);
    expect(offered.choices).toEqual({
      models: [],
      efforts: [
        { id: "low", label: "low" },
        { id: "medium", label: "medium" },
        { id: "high", label: "high" },
        { id: "xhigh", label: "extra high" },
        { id: "max", label: "max" },
      ],
    });
    expect(offered.modelInput).toBe(true);
    expect(offered.continuationHint).toBe(codex.invocation.continuationHint);
    expect(offered.notice).toBe(codex.invocation.sendNotice);
  });

  it("says a command with no location is not installed, whatever the agent declares", () => {
    for (const agent of AGENT_DESCRIPTORS) expect(offeredAgent(agent, [{ id: "rdd-plan", location: undefined }]).commands).toEqual([{ id: "rdd-plan", available: false, reason: "not-installed" }]);
  });

  it("says a command is not supported by an agent that composes none", () => {
    expect(offeredAgent({ id: "x", displayName: "X", invocation: { fixedArguments: [], promptPrefix: [], refusePrompt: () => undefined } }, installed("/p")).commands).toEqual(ids.map((id) => ({ id, available: false, reason: "not-supported" })));
  });

  it("says a command is limited, with the agent's own explanation", () => {
    const location = at("/pro)ject");
    expect(offeredAgent(codex, [{ id: "rdd-plan", location }]).commands).toEqual([{ id: "rdd-plan", available: false, reason: "limited", explanation: codex.invocation.commandLimitation?.("rdd-plan", location) }]);
  });

  it("gives no continuation hint for an agent that can continue a conversation", () => {
    const both: AgentDescriptor = { ...codex, invocation: { ...codex.invocation, sessionIdentity: { start: () => [], resume: () => [] } } };
    expect("continuationHint" in offeredAgent(both, [])).toBe(false);
  });
});
