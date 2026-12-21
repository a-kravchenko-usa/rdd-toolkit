import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

// Story v3/010, slice 5 (test support only): the bundled methodology (2.3.0 and later) carries the Skill `rdd-rename-version`, so a project that the Toolkit initializes records and holds it. The
// few tests that mean "a project on methodology 2.2.0, which has no such Skill" (Studio must say the command is not installed there, SC-003 case c) make one by removing what `rdd init`
// installed: the Skill file of each integration and its resource in the manifest. Nothing else of the project changes.

interface Manifest {
  integrations: { id: string; resources: { path: string; kind: string }[] }[];
  [key: string]: unknown;
}

/** Removes the rename Skill from the project as a methodology without it would have left it; returns the project's root. */
export function removeRenameSkill(root: string): string {
  const file = path.join(root, ".rdd", "manifest.json");
  const manifest = JSON.parse(readFileSync(file, "utf8")) as Manifest;
  for (const integration of manifest.integrations) {
    const stale = integration.resources.filter((entry) => entry.path.endsWith("/rdd-rename-version/SKILL.md"));
    for (const entry of stale) rmSync(path.join(root, ...entry.path.split("/")), { force: true });
    integration.resources = integration.resources.filter((entry) => !stale.includes(entry));
  }
  writeFileSync(file, `${JSON.stringify(manifest, null, 2)}\n`);
  return root;
}
