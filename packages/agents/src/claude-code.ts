import { RddFailure } from "@rdd-toolkit/core";
import type { InstallableResource, ResourceKind } from "@rdd-toolkit/core";
import type { AgentAdapter, AgentContribution } from "./contract.js";

/**
 * The only two declarations in the product that name a development-copy file or folder (a
 * guard in tools/methodology allows exactly these two lines): where Claude Code discovers
 * project skills, and the content of the pointer that makes it load the project's constitution
 * and methodology documents: four imports, each ended by one line feed (plan §1.4, decisions D-1
 * and D-3; Story 009, decision D-14). They describe what to install; nothing here reads them.
 */
const SKILLS_ROOT = ".claude/skills";
const POINTER = "@AGENTS.md\n@DEVELOPMENT_METHODOLOGY.md\n@PRODUCT_METHODOLOGY.md\n@TEST_METHODOLOGY.md\n";

const POINTER_PATH = "CLAUDE.md";
const SKILL_PATH = new RegExp(`^${SKILLS_ROOT.replace(/[.]/g, "\\.")}/([^/]+)/SKILL\\.md$`);

/** Refused so a prompt can never be dispatched as one of Claude Code's own subcommands (plan §0.5, D-4). */
const SINGLE_LOWERCASE_WORD = /^[a-z][a-z0-9-]*$/;
const PROMPT_REFUSAL =
  "the prompt cannot be passed to Claude Code: a prompt that is a single lowercase word is refused to protect against Claude Code subcommand dispatch";

/**
 * Story v2/010 (FR-014, decision PD-2): the choices Claude Code's `--model` and `--effort` are declared with, the levels present
 * both in the installed agent's help and in its current reference. A model is named by its alias, which the agent resolves.
 */
const MODELS = [
  ["opus", "Opus"],
  ["sonnet", "Sonnet"],
  ["haiku", "Haiku"],
] as const;
const EFFORTS = ["low", "medium", "high", "max"] as const;
const SESSION_CHOICES = Object.freeze({
  models: MODELS.map(([id, label]) => ({ id, label, arguments: ["--model", id] })),
  efforts: EFFORTS.map((level) => ({ id: level, label: level, arguments: ["--effort", level] })),
});

function contribute(resources: readonly InstallableResource[]): AgentContribution {
  const skills = resources.filter((r) => r.kind === "skill");
  const directories = new Set<string>([SKILLS_ROOT.slice(0, SKILLS_ROOT.indexOf("/")), SKILLS_ROOT]);
  const files: AgentContribution["files"][number][] = [];
  for (const skill of skills) {
    const match = SKILL_PATH.exec(skill.path);
    if (match === null) {
      throw new RddFailure(
        "operational",
        `the claude-code integration cannot install methodology resource ${JSON.stringify(skill.path)}: it is not a ${SKILLS_ROOT}/<name>/SKILL.md file`,
      );
    }
    directories.add(`${SKILLS_ROOT}/${match[1] ?? ""}`);
    files.push({ path: skill.path, kind: "skill", content: new Uint8Array(skill.bytes) });
  }
  files.push({ path: POINTER_PATH, kind: "template", content: new TextEncoder().encode(POINTER) });
  return {
    directories: [...directories].sort(),
    files: files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  };
}

/**
 * Story 005 FR-017 and Story 009 FR-037 (decision PD-3): when the pointer file is not the
 * Toolkit's, it was preserved without changes, the four imports it needs are named, and whether
 * Claude Code loads them is the user's responsibility. The imports come from the pointer's own
 * lines, so no further file name is declared here. The note has no final period: the renderer
 * of the `adopt` report appends it.
 */
function unmanagedNote(path: string): string | undefined {
  if (path !== POINTER_PATH) return undefined;
  const imports = POINTER.trim().split("\n");
  const last = imports[imports.length - 1] ?? "";
  const list = `${imports.slice(0, -1).join(", ")} and ${last}`;
  return `Your ${POINTER_PATH} was preserved without changes. Ensure it includes the four required imports: ${list}. You are responsible for ensuring Claude Code loads these files`;
}

/** An update may write only the pointer, as a template: the skills it contributes are bundled resources and need no rule of the adapter's. */
function admits(path: string, kind: ResourceKind): boolean {
  return path === POINTER_PATH && kind === "template";
}

/** Claude Code, the only agent the Toolkit ships support for in v1. */
export const claudeCodeAdapter: AgentAdapter = {
  id: "claude-code",
  displayName: "Claude Code",
  executable: "claude",
  contribute,
  unmanagedNote,
  admits,
  invocation: {
    fixedArguments: [],
    promptPrefix: ["--"],
    commandPrompt: (command, text) => (text === "" ? `/${command}` : `/${command} ${text}`),
    refusePrompt: (prompt) => (SINGLE_LOWERCASE_WORD.test(prompt) ? PROMPT_REFUSAL : undefined),
    sessionChoices: SESSION_CHOICES,
    // `/effort` alone opens Claude Code's picker, where `s` keeps the level to the session; given a level it would save it as the user's default, so none is given
    effortChange: Object.freeze({ prompt: "/effort", hint: "Press Enter to open Claude Code's picker, choose a level, then press s to keep it to this session." }),
    sessionIdentity: {
      start: (id) => ["--session-id", id],
      resume: (id) => ["--resume", id],
    },
  },
};
