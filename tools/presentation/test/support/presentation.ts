// The presentation workspace inside a fixture repository (Story v3/005, Slice 8): the files a build of the package reads, copied from this
// repository as they are. Since Slice 9 also RDD Studio's application, which the provenance step builds, and the release tool's own sources, whose
// digest the compatibility gate compares. Git runs only in the fixture repository, apart from one reading `ls-files` here.
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { toolSourcesDigest } from "../../src/compatibility.js";
import { MARKER } from "../../src/builders/presentation-checks.js";
import { repositoryRoot } from "../../src/root.js";
import type { FixtureRepo } from "./repo.js";

const PARTS = [
  ...["package.json", "CONTRACTS.md", "LICENSE", "THIRD-PARTY-NOTICES.md", "scripts", "src", "test/fixtures/snapshot"].map((part) => `packages/presentation/${part}`),
  ...["core", "methodology", "schemas", "agents"].flatMap((name) => [`packages/${name}/package.json`, `packages/${name}/src`]),
];

export function addPresentationWorkspace(repo: FixtureRepo): void {
  for (const part of PARTS) cpSync(path.join(repositoryRoot, part), path.join(repo.root, part), { recursive: true });
}

/** Changes one occurrence of `from` in a text file of the fixture; fails when it is not there. */
export function change(repo: FixtureRepo, file: string, from: string, to: string): void {
  const text = repo.read(file).toString("utf8");
  if (!text.includes(from)) throw new Error(`${file} does not contain ${JSON.stringify(from)}`);
  repo.write(file, text.replace(from, to));
}

/** RDD Studio's application as the provenance step reads it: every file Git would commit, without its tests. */
export function addStudio(repo: FixtureRepo): void {
  const listed = spawnSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "apps/studio"], { cwd: repositoryRoot, encoding: "utf8" });
  if (listed.status !== 0) throw new Error(listed.stderr);
  // A file Git still tracks may be gone from the working tree (moved by this Story and not yet committed): only what exists is copied.
  for (const file of listed.stdout.split("\0").filter((name) => name && !name.startsWith("apps/studio/test/") && existsSync(path.join(repositoryRoot, name)))) cpSync(path.join(repositoryRoot, file), path.join(repo.root, file));
}

/** The release tool's sources, so that a fixture's compatibility record can name the tool that made it. Returns their digest. */
export function addToolSources(repo: FixtureRepo): string {
  cpSync(path.join(repositoryRoot, "tools/presentation/src"), path.join(repo.root, "tools/presentation/src"), { recursive: true });
  return toolSourcesDigest(repo.root, null);
}

/** A compatibility record at `records/compatibility.md`, as the gate reads it. Returns its reference. */
export function recordCompatibility(repo: FixtureRepo, digest: string, result = "compatible"): string {
  repo.write("records/compatibility.md", `# Compatibility\n\n## Run of 2026-12-17\n\n- **Result:** ${result}\n- **Tool sources:** ${digest}\n- **Consumer revision:** fixture\n`);
  return "records/compatibility.md#run-of-2026-12-17";
}

const COMPONENT_ENTRIES = ["world", "windows", "commands", "preview", "source"] as const;
const WORKBENCH_ENTRY = "packages/presentation/src/workbench/index.ts";

/**
 * Makes every component entry of the fixture's package a stub that exports nothing, marked "Not yet provided", whatever this repository's package
 * provides today: the state of the package before Story v3/005's Slices 10 to 15.
 */
export function stubEntries(repo: FixtureRepo): void {
  const manifest = JSON.parse(repo.read("packages/presentation/package.json").toString("utf8")) as { exports: Record<string, unknown>; sideEffects: string[] };
  let contracts = repo.read("packages/presentation/CONTRACTS.md").toString("utf8");
  for (const entry of COMPONENT_ENTRIES) {
    repo.write(`packages/presentation/src/${entry}/index.ts`, "export {};\n");
    rmSync(path.join(repo.root, `packages/presentation/src/${entry}/browser.ts`), { force: true });
    manifest.exports[`./${entry}`] = { types: `./dist/${entry}/index.d.ts`, default: `./dist/${entry}/index.js` };
    manifest.sideEffects = manifest.sideEffects.filter((file) => file !== `./dist/${entry}/browser.js`);
    contracts = contracts.replace(`| \`./${entry}\` | Provided |`, `| \`./${entry}\` | Not yet provided |`);
  }
  // Story v3.2/002: the internal Workbench entry is made of the entries above, so it holds nothing while they do
  repo.write(WORKBENCH_ENTRY, "export {};\n");
  repo.write("packages/presentation/package.json", `${JSON.stringify(manifest, null, 2)}\n`);
  repo.write("packages/presentation/CONTRACTS.md", contracts);
}

/**
 * Makes the fixture's package complete: each component entry this repository provides is its real code again, and each that is still a stub here
 * becomes a module carrying the marker, marked provided. A stand-in, so that an ordered release can hold the artifact (FR-053).
 */
export function completeEntries(repo: FixtureRepo): void {
  for (const file of ["package.json", "CONTRACTS.md"]) cpSync(path.join(repositoryRoot, "packages/presentation", file), path.join(repo.root, "packages/presentation", file));
  cpSync(path.join(repositoryRoot, WORKBENCH_ENTRY), path.join(repo.root, WORKBENCH_ENTRY));
  const contracts = readFileSync(path.join(repositoryRoot, "packages/presentation/CONTRACTS.md"), "utf8");
  for (const entry of COMPONENT_ENTRIES) {
    if (contracts.includes(`| \`./${entry}\` | Provided |`)) {
      cpSync(path.join(repositoryRoot, "packages/presentation/src", entry), path.join(repo.root, "packages/presentation/src", entry), { recursive: true });
      continue;
    }
    repo.write(`packages/presentation/src/${entry}/index.ts`, `// A fixture stand-in for the ${entry} entry.\nexport const presentationMarker = "${MARKER}";\n`);
    change(repo, "packages/presentation/CONTRACTS.md", `| \`./${entry}\` | Not yet provided |`, `| \`./${entry}\` | Provided |`);
  }
}
