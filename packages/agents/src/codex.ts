import { RddFailure } from "@rdd-toolkit/core";
import type { InstallableResource } from "@rdd-toolkit/core";
import type { AgentAdapter, AgentContribution, CommandLocation } from "./contract.js";

/**
 * Story v3/002: where Codex discovers project skills. The distributed skills are installed here unchanged, byte for byte, under their
 * own names. Nothing else is installed: Codex reads the project's constitution by its own discovery, so there is no pointer file, and
 * nothing is written into Codex's own project folder.
 */
const SKILLS_ROOT = ".agents/skills";

/** The end of a distributed skill's path: its name and its file. Where the methodology keeps them is the methodology's business. */
const DISTRIBUTED_SKILL = /(?:^|\/)skills\/([^/]+)\/SKILL\.md$/;

/**
 * Story v3/002, FR-011 and AC-012: Codex reads its prompt with the same argument parser that owns its options and subcommands. The
 * prompt is passed after `--`; on top of that, the two shapes that parser could take for something else are refused.
 */
const SINGLE_LOWERCASE_WORD = /^[a-z][a-z0-9-]*$/;
const SUBCOMMAND_REFUSAL =
  "the prompt cannot be passed to OpenAI Codex: a prompt that is a single lowercase word is refused to protect against Codex subcommand dispatch";
const OPTION_REFUSAL = 'the prompt cannot be passed to OpenAI Codex: a prompt that begins with "-" is refused so that it can never be read as a Codex option';

function refusePrompt(prompt: string): string | undefined {
  if (prompt.startsWith("-")) return OPTION_REFUSAL;
  return SINGLE_LOWERCASE_WORD.test(prompt) ? SUBCOMMAND_REFUSAL : undefined;
}

/**
 * Story v3/002, decisions D12 and D14: a methodology command names the project's own Skill file, as `[$<name>](<absolute path>)`.
 * A plain `$<name>` selects nothing when another enabled Skill has that name, so there is no plain form and no fallback to one.
 *
 * This syntax is in Codex's source and NOT in OpenAI's documentation. It was verified against a real Codex 0.178.0, and is to be
 * verified again before a newer version is stated as supported. In that source the path ends at the first `)`, with no escaping
 * and no percent-decoding, so a path that holds one cannot be named. Anything else that would leave the reference in doubt is
 * refused as well.
 */
const WORKAROUND = "Everything else in this project keeps working. One possible workaround is renaming the folder so that its path does not contain it.";

function cannotName(what: string): string {
  return `Studio can't send commands to OpenAI Codex in this project: the project's path contains ${what}, and Codex can't open a Skill by a path with it. ${WORKAROUND}`;
}

/** Whether any character of `value` has a code point that `test` answers for. */
function holds(value: string, test: (code: number) => boolean): boolean {
  return Array.from(value).some((character) => test(character.codePointAt(0) ?? 0));
}

function commandLimitation(command: string, location: CommandLocation): string | undefined {
  if (location.skillPath !== `${SKILLS_ROOT}/${command}/SKILL.md`) return "Studio can't send this command to OpenAI Codex: its Skill is not recorded where Codex looks for this project's Skills.";
  const { root } = location;
  if (!root.startsWith("/")) return "Studio can't send commands to OpenAI Codex in this project: the project's location is not an absolute path.";
  if (root.includes(")")) return cannotName('a closing parenthesis ")"');
  if (root.includes("\\")) return cannotName('a backslash "\\"');
  if (holds(root, (code) => code < 0x20 || (code >= 0x7f && code <= 0x9f) || code === 0x2028 || code === 0x2029)) return cannotName("a line break or another control character");
  if (holds(root, (code) => code === 0xfffd || (code >= 0xd800 && code <= 0xdfff))) return cannotName("characters that are not valid text");
  return undefined;
}

function commandPrompt(command: string, text: string, location?: CommandLocation): string | undefined {
  if (location === undefined || commandLimitation(command, location) !== undefined) return undefined;
  const root = location.root.endsWith("/") ? location.root.slice(0, -1) : location.root;
  const reference = `[$${command}](${root}/${location.skillPath})`;
  return text === "" ? reference : `${reference} ${text}`;
}

/**
 * Story v3/002, decision D13: Codex scans the whole prompt for `$name`, so a mention in the user's own words loads that Skill too.
 * The user is told which, and the text is left exactly as written. A name written entirely in capitals is taken for an environment
 * variable, which Codex passes over, and is not reported.
 */
const MENTION = /\$([A-Za-z][A-Za-z0-9_:-]*)/g;
const VARIABLE_SHAPED = /^[A-Z][A-Z0-9_]*$/;
const NAMED = 3;

function commandNotice(_command: string, text: string): string | undefined {
  const names = [...new Set(Array.from(text.matchAll(MENTION), (match) => match[1] ?? ""))].filter((name) => !VARIABLE_SHAPED.test(name));
  if (names.length === 0) return undefined;
  const shown = names.slice(0, NAMED).map((name) => `$${name}`);
  if (names.length > NAMED) shown.push(`${String(names.length - NAMED)} more`);
  const list = shown.length === 1 ? (shown[0] ?? "") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1) ?? ""}`;
  return `Your text mentions ${list}. Codex may load ${names.length === 1 ? "that Skill" : "those Skills"} as well. Your text is sent as it is.`;
}

/**
 * Story v3/002, experiment A9, wording approved by the Product Owner: a folder Codex has marked untrusted runs the project's
 * Skills without the project's constitution, and Codex's own dialog does not say so. Nothing is detected: the line is always shown.
 */
const SEND_NOTICE = "If Codex offers to “Open restricted”, it won’t load this project’s agent instructions, so the command would run without your project’s rules.";

function refuse(path: string, why: string): never {
  throw new RddFailure("operational", `the codex integration cannot install methodology resource ${JSON.stringify(path)}: ${why}`);
}

function contribute(resources: readonly InstallableResource[]): AgentContribution {
  const directories = new Set<string>([SKILLS_ROOT.slice(0, SKILLS_ROOT.indexOf("/")), SKILLS_ROOT]);
  const files: AgentContribution["files"][number][] = [];
  const names = new Set<string>();
  for (const skill of resources.filter((r) => r.kind === "skill")) {
    const name = DISTRIBUTED_SKILL.exec(skill.path)?.[1] ?? refuse(skill.path, "it is not a skills/<name>/SKILL.md file");
    if (names.has(name.toLowerCase())) refuse(skill.path, "another skill has the same name");
    names.add(name.toLowerCase());
    directories.add(`${SKILLS_ROOT}/${name}`);
    files.push({ path: `${SKILLS_ROOT}/${name}/SKILL.md`, kind: "skill", content: new Uint8Array(skill.bytes) });
  }
  return {
    directories: [...directories].sort(),
    files: files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)),
  };
}

/**
 * FR-019 and decision D3: no reliable, supported way to obtain and associate the exact id of a Codex session has been established
 * here, so no conversation identity is declared, and the user is pointed to Codex's own way of carrying a conversation on.
 */
const CONTINUATION_HINT = "Continuing an OpenAI Codex conversation from Studio is not available. To carry one on, run codex resume in a terminal.";

/**
 * Story v3/002, decision D15: every Codex the Toolkit starts is started with this. By default Codex runs a task in a shared
 * background server and the program in the terminal only connects to it, so a task went on editing the project after Studio had
 * closed its terminal. With this option the task lives in the started process and ends with it. Verified against a real Codex
 * 0.178.0, and to be verified again before a newer version is stated as supported. It changes no permission, approval, sandbox or
 * trust setting.
 */
const FIXED_ARGUMENTS = Object.freeze(["--no-daemon"]);

/**
 * Story v3/002, FR-017 and decision D2: the closed set of reasoning efforts, each with the one configuration override the Toolkit
 * may pass, which applies to that session and saves nothing. They are the levels every model of Codex 0.178.0 supports.
 */
const EFFORTS = [
  ["low", "low"],
  ["medium", "medium"],
  ["high", "high"],
  ["xhigh", "extra high"],
  ["max", "max"],
] as const;
const SESSION_CHOICES = Object.freeze({
  // No list of models: Codex's change too often to keep, so the user types an id (decision D9).
  models: [],
  efforts: EFFORTS.map(([id, label]) => ({ id, label, arguments: ["-c", `model_reasoning_effort=${id}`] })),
});

/** Story v3/002, decision D9: a typed model id, passed as one argument value. Whether such a model exists is for Codex to say. */
const MODEL_ID = /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,255}$/;

/**
 * Story v3/002, FR-018: Codex's own menu for the model and effort of a running session. What its two keys do was verified against a
 * real Codex 0.178.0: `s` keeps the choice to the session, and Enter saves it as the user's default.
 */
const EFFORT_CHANGE = Object.freeze({
  prompt: "/model",
  hint: "Press Enter to open Codex's menu, choose a model and a level, then press s to keep them to this session. Pressing Enter there saves them as your default.",
});

/** OpenAI Codex. It declares no conversation identity: see the continuation hint above. */
export const codexAdapter: AgentAdapter = {
  id: "codex",
  displayName: "OpenAI Codex",
  executable: "codex",
  skillsRoot: SKILLS_ROOT,
  contribute,
  invocation: {
    fixedArguments: FIXED_ARGUMENTS,
    promptPrefix: ["--"],
    commandPrompt,
    commandLimitation,
    commandNotice,
    sendNotice: SEND_NOTICE,
    refusePrompt,
    sessionChoices: SESSION_CHOICES,
    modelInput: { arguments: (id) => (MODEL_ID.test(id) ? [`--model=${id}`] : undefined) },
    effortChange: EFFORT_CHANGE,
    continuationHint: CONTINUATION_HINT,
  },
};
