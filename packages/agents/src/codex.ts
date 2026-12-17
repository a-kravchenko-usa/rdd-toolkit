import { RddFailure } from "@rdd-toolkit/core";
import type { InstallableResource } from "@rdd-toolkit/core";
import { SKILLS_ROOT, codexDescriptor } from "./codex-invocation.js";
import type { AgentAdapter, AgentContribution } from "./contract.js";

/** The end of a distributed skill's path: its name and its file. Where the methodology keeps them is the methodology's business. */
const DISTRIBUTED_SKILL = /(?:^|\/)skills\/([^/]+)\/SKILL\.md$/;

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

/** OpenAI Codex. How it is invoked is its descriptor's. */
export const codexAdapter: AgentAdapter = {
  id: codexDescriptor.id,
  displayName: codexDescriptor.displayName,
  executable: "codex",
  skillsRoot: SKILLS_ROOT,
  contribute,
  invocation: codexDescriptor.invocation,
};
