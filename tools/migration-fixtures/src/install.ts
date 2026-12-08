import { copyFile, lstat, mkdir, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { Rejection } from "./errors.js";

/**
 * Overlays the development copy's methodology rules and Skills onto a project initialized by the
 * repository build, producing a **rehearsal** environment (plan section 4.10). The project's
 * manifest records do not match these files, so the result is never evidence for a criterion that
 * depends on the manifest or on a Toolkit command. The root of the development copy is always an
 * explicit argument.
 */
const RULE_FILES = ["DEVELOPMENT_METHODOLOGY.md", "TEST_METHODOLOGY.md"];
const SKILLS = ".claude/skills";

/** Refuses a destination whose existing parts include a link, so nothing is ever written through one. */
async function refuseLinks(project: string, relative: string): Promise<void> {
  let current = project;
  for (const segment of relative.split("/")) {
    current = path.join(current, segment);
    try {
      if ((await lstat(current)).isSymbolicLink()) throw new Rejection(`${relative} passes through a link in the project`);
    } catch (error) {
      if (error instanceof Rejection) throw error;
      return;
    }
  }
}

export async function installDevelopmentCopy(project: string, from: string): Promise<string[]> {
  const installed: string[] = [];
  await refuseLinks(project, SKILLS);
  for (const file of RULE_FILES) {
    await refuseLinks(project, file);
    try {
      await readFile(path.join(from, file));
    } catch {
      throw new Rejection(`the development copy at the given root has no ${file}`);
    }
    await copyFile(path.join(from, file), path.join(project, file));
    installed.push(file);
  }
  const skillRoot = path.join(from, ...SKILLS.split("/"));
  let names: string[];
  try {
    names = (await readdir(skillRoot, { withFileTypes: true })).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  } catch {
    throw new Rejection("the development copy at the given root has no Skills folder");
  }
  for (const name of names) {
    const source = path.join(skillRoot, name, "SKILL.md");
    try {
      await readFile(source);
    } catch {
      continue;
    }
    const destination = path.join(project, ...SKILLS.split("/"), name);
    await mkdir(destination, { recursive: true });
    await copyFile(source, path.join(destination, "SKILL.md"));
    installed.push(`${SKILLS}/${name}/SKILL.md`);
  }
  return installed;
}
