// One artifact build, for any kind (Story v3/005, Slice 8, plan §3.2). A builder says what a kind's package consists of, how it is
// bound to a revision and what is checked on it fresh; the steps around that are the same for every kind and live here: write the
// package directory, bind it, check it, pack it offline, and require the tarball to be exactly what was checked.
import { readFileSync } from "node:fs";
import path from "node:path";
import { BuildRefusal, listFiles, pack, writePackage } from "./build.js";
import type { ArtifactIdentity, ArtifactKind } from "./manifest.js";
import { tarballName } from "./paths.js";
import { readTarball } from "./tar.js";

/** A kind's package as assembled from the working state, before its identity file is added. */
export interface Assembled {
  /** Every file of the package but `rdd-artifact.json`, by its path inside the package. */
  files: Map<string, Buffer>;
  /** The contract majors the artifact declares. */
  contracts: Record<string, number>;
  /** What keeps the written package from being bound to the revision; absent when no revision was given. */
  binding?: (onDisk: ReadonlyMap<string, Buffer>) => string[];
  /** The kind's checks of the written package. */
  freshProblems: (packageDirectory: string, onDisk: ReadonlyMap<string, Buffer>) => string[];
}

export interface ArtifactBuilder {
  readonly kind: ArtifactKind;
  readonly package: string;
  /**
   * Assembles the package from a fresh build in `scratch`, a directory outside the workspace that the build may fill. With a
   * `revision`, a second and independent build from that revision's files is prepared for the binding.
   */
  assemble(root: string, revision: string | null, scratch: string, version: string): Assembled;
}

export interface Built {
  files: Map<string, Buffer>;
  tarball: string;
  integrity: string;
}

/** The files of a package tarball, by their path inside `package/`. */
export function tarballFiles(bytes: Buffer): Map<string, Buffer> {
  return new Map(readTarball(bytes).filter((entry) => entry.type === "file").map((entry) => [entry.path.slice("package/".length), entry.data]));
}

/** Assembles, binds, checks and packs a fresh artifact in `scratch`. `staged` is a test seam: it may change the written package before the binding. */
export function buildArtifact(builder: ArtifactBuilder, root: string, revision: string | null, scratch: string, version: string, producedBy: { release: string; commit: string }, staged?: (dir: string) => void): Built {
  const assembled = builder.assemble(root, revision, scratch, version);
  const files = new Map(assembled.files);
  const identity: ArtifactIdentity = { package: builder.package, version, producedBy, contracts: assembled.contracts };
  files.set("rdd-artifact.json", Buffer.from(`${JSON.stringify(identity, null, 2)}\n`));
  const packageDirectory = path.join(scratch, "package");
  writePackage(packageDirectory, files);
  staged?.(packageDirectory);
  const onDisk = new Map(listFiles(packageDirectory).map((file) => [file, readFileSync(path.join(packageDirectory, file))]));
  const binding = assembled.binding?.(onDisk) ?? [];
  if (binding.length > 0) throw new BuildRefusal(binding);
  const problems = assembled.freshProblems(packageDirectory, onDisk);
  if (problems.length > 0) throw new BuildRefusal(problems);
  const packed = pack(packageDirectory, path.join(scratch, "out"));
  if (path.basename(packed.file) !== tarballName(builder.package, version)) throw new BuildRefusal([`npm pack wrote ${path.basename(packed.file)}`]);
  const inTarball = tarballFiles(readFileSync(packed.file));
  if (JSON.stringify([...inTarball.keys()].sort()) !== JSON.stringify([...onDisk.keys()].sort()) || [...onDisk].some(([file, bytes]) => !inTarball.get(file)?.equals(bytes))) {
    throw new BuildRefusal(["the packed tarball differs from the checked package directory"]);
  }
  return { files: onDisk, tarball: packed.file, integrity: packed.integrity };
}
