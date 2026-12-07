#!/usr/bin/env node
// The ONLY entry that may use the network (plan §4.12, FR-024). It is never imported by any other module, script or
// test, and it is never run by `npm test`, by packing or by any verification: it is invoked explicitly, by hand, to
// obtain the official Node distributions and the official Node container image for the isolated verification runs.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { checksumResult, parseShasums, SIGNATURE_NOT_PERFORMED } from "./checksums.js";

function usage(): never {
  process.stderr.write("usage: acquire.js node <version> --into <dir> --evidence <dir> | image <tag> --evidence <dir> | remove --evidence <dir>\n");
  process.exit(2);
}

const [command, subject] = process.argv.slice(2);
const all = process.argv.slice(2);
const option = (name: string): string | undefined => {
  const index = all.indexOf(name);
  return index === -1 ? undefined : all[index + 1];
};

const evidence = option("--evidence");

function save(name: string, value: unknown): void {
  if (evidence === undefined) usage();
  mkdirSync(path.join(evidence, "acquisition"), { recursive: true });
  writeFileSync(path.join(evidence, "acquisition", `${name}.json`), `${JSON.stringify(value, null, 2)}\n`);
}

async function acquireNode(version: string, into: string): Promise<number> {
  const base = `https://nodejs.org/dist/v${version}`;
  const archive = `node-v${version}-darwin-arm64.tar.gz`;
  const sums = await (await fetch(`${base}/SHASUMS256.txt`)).text();
  const response = await fetch(`${base}/${archive}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  const checksum = checksumResult(archive, bytes, parseShasums(sums));
  const entry = { item: `node ${version}`, source: `${base}/${archive}`, version, size: bytes.length, sha256: checksum.actual, checksum, signature: SIGNATURE_NOT_PERFORMED, extractedTo: undefined as string | undefined, run: checksum.result === "match" ? "acquired" : "not run" };
  if (checksum.result === "match") {
    mkdirSync(into, { recursive: true });
    const file = path.join(into, archive);
    writeFileSync(file, bytes);
    const result = spawnSync("tar", ["-xzf", file, "-C", into], { encoding: "utf8" });
    rmSync(file, { force: true });
    if (result.status !== 0) entry.run = "not run";
    else entry.extractedTo = path.join(into, `node-v${version}-darwin-arm64`);
  }
  save(`node-${version}`, entry);
  process.stdout.write(`node ${version}: checksum ${checksum.result}; signature ${SIGNATURE_NOT_PERFORMED.result}; ${entry.run}\n`);
  return entry.run === "acquired" ? 0 : 1;
}

function docker(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync("docker", args, { encoding: "utf8", timeout: 900_000 });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function acquireImage(tag: string): number {
  const before = docker(["image", "inspect", "--format", "{{.Id}}", tag]).status === 0;
  const pull = docker(["pull", tag]);
  if (pull.status !== 0) {
    save(`image-${tag.replace(/[^A-Za-z0-9.-]/g, "_")}`, { item: `image ${tag}`, tag, run: "not run", reason: pull.stderr.trim().split("\n").slice(-2).join(" "), presentBefore: before });
    process.stdout.write(`image ${tag}: not run (${pull.stderr.trim().split("\n").pop() ?? ""})\n`);
    return 1;
  }
  const digest = docker(["image", "inspect", "--format", "{{index .RepoDigests 0}}", tag]).stdout.trim();
  const size = Number(docker(["image", "inspect", "--format", "{{.Size}}", tag]).stdout.trim());
  const osRelease = docker(["run", "--rm", "--network", "none", tag, "cat", "/etc/os-release"]).stdout.split("\n").filter((line) => /^(PRETTY_NAME|VERSION_ID)=/.test(line)).join("; ");
  save(`image-${tag.replace(/[^A-Za-z0-9.-]/g, "_")}`, {
    item: `image ${tag}`,
    tag,
    digest,
    size,
    osRelease,
    presentBefore: before,
    pulledByThisRun: !before,
    checksum: { result: "digest recorded", note: "Docker's content-addressed digest is recorded; it identifies the image, and is not an independent authenticity check." },
    signature: { result: "not performed", reason: "no image signature (for example Docker Content Trust) is verified" },
    run: "acquired",
  });
  process.stdout.write(`image ${tag}: ${digest}; ${before ? "was present before" : "pulled by this run"}\n`);
  return 0;
}

function remove(): number {
  if (evidence === undefined) usage();
  const folder = path.join(evidence, "acquisition");
  if (!existsSync(folder)) return 0;
  for (const name of readdirSync(folder).filter((file) => file.endsWith(".json"))) {
    const entry = JSON.parse(readFileSync(path.join(folder, name), "utf8")) as { extractedTo?: string; tag?: string; pulledByThisRun?: boolean; removed?: boolean };
    if (entry.extractedTo !== undefined) {
      rmSync(entry.extractedTo, { recursive: true, force: true });
      entry.removed = true;
    }
    if (entry.tag !== undefined && entry.pulledByThisRun === true) {
      docker(["rmi", entry.tag]);
      entry.removed = true;
    }
    writeFileSync(path.join(folder, name), `${JSON.stringify(entry, null, 2)}\n`);
  }
  process.stdout.write("removed: the acquired Node directories and only the images this acquisition pulled\n");
  return 0;
}

if (command === "node" && subject !== undefined && option("--into") !== undefined) process.exitCode = await acquireNode(subject, option("--into") as string);
else if (command === "image" && subject !== undefined) process.exitCode = acquireImage(subject);
else if (command === "remove") process.exitCode = remove();
else usage();
