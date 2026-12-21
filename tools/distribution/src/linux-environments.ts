import { spawnSync } from "node:child_process";

// Story v2.2/004 (plan §5, D-1, FR-016, FR-017): the Linux environments the installed package is verified in, and the evidence tier each belongs to. An environment is a
// distribution release, a processor and a Node.js version. Its image is stock Debian 12 or Ubuntu 24.04 with Git and `ps` added and the Node.js of the official Node.js
// image copied in, as a normal user, with no compiler: nothing a stock server image would not have, and nothing that could build the package's one native file.

export type Distribution = "debian-12" | "ubuntu-24.04";
export type Architecture = "arm64" | "x64";
/** V1: a container on an arm64 kernel. V2: an x64 userland under emulation on an arm64 kernel. V3: native, on a runner's own kernel. */
export type Tier = "V1" | "V2" | "V3";

export interface LinuxEnvironment {
  readonly distribution: Distribution;
  readonly architecture: Architecture;
  readonly node: string;
}

export const DISTRIBUTIONS: Readonly<Record<Distribution, { readonly label: string; readonly base: string }>> = {
  "debian-12": { label: "Debian 12", base: "debian:12" },
  "ubuntu-24.04": { label: "Ubuntu 24.04", base: "ubuntu:24.04" },
};
export const NODE_VERSIONS: readonly string[] = ["20.19.0", "22.12.0", "24.22.2"];
export const ARCHITECTURES: readonly Architecture[] = ["arm64", "x64"];

export const labelOf = (distribution: Distribution): string => DISTRIBUTIONS[distribution].label;
export const platformOf = (architecture: Architecture): "linux/arm64" | "linux/amd64" => (architecture === "arm64" ? "linux/arm64" : "linux/amd64");
export const environmentId = (environment: LinuxEnvironment): string => `${environment.distribution}:${environment.architecture}:${environment.node}`;
export const imageTag = (environment: LinuxEnvironment): string => `rdd-linux-${environment.distribution}-${environment.architecture}-node${environment.node}`;

/**
 * The tier a run belongs to, from what the machine that ran it is, and never more: a container of the same processor on a Linux machine is native (V3); arm64 on an arm64 host (a
 * Mac's Docker VM) is V1; x64 on an arm64 host runs under emulation (V2). Any other pairing (arm64 on an x64 host, x64 on a non-Linux x64 host) has no tier: `undefined`.
 */
export function tierFor(architecture: Architecture, host: { readonly platform: string; readonly arch: string } = { platform: process.platform, arch: process.arch }): Tier | undefined {
  if (host.platform === "linux" && host.arch === architecture) return "V3";
  if (architecture === "arm64" && host.arch === "arm64") return "V1";
  if (architecture === "x64" && host.arch === "arm64") return "V2";
  return undefined;
}

/** `debian-12:arm64:22.12.0`. */
export function parseEnvironment(text: string): LinuxEnvironment {
  const [distribution, architecture, node, extra] = text.split(":");
  if (extra !== undefined || distribution === undefined || !(distribution in DISTRIBUTIONS)) throw new Error(`unknown distribution in "${text}"`);
  if (architecture !== "arm64" && architecture !== "x64") throw new Error(`unknown architecture in "${text}"`);
  if (node === undefined || !/^\d+\.\d+\.\d+$/.test(node)) throw new Error(`no exact Node.js version in "${text}"`);
  return { distribution: distribution as Distribution, architecture, node };
}

/** The matrix of the plan: both distributions, both processors, the three Node.js versions. */
export function allEnvironments(): LinuxEnvironment[] {
  const found: LinuxEnvironment[] = [];
  for (const distribution of Object.keys(DISTRIBUTIONS) as Distribution[]) for (const architecture of ARCHITECTURES) for (const node of NODE_VERSIONS) found.push({ distribution, architecture, node });
  return found;
}

/** The image's definition. No file of the repository is part of it (the build has no context). */
export const DOCKERFILE = `ARG NODE_IMAGE
ARG BASE
FROM \${NODE_IMAGE} AS node
FROM \${BASE}
RUN apt-get update \\
 && apt-get install -y --no-install-recommends git procps ca-certificates \\
 && rm -rf /var/lib/apt/lists/* \\
 && useradd -m -u 1001 -s /bin/bash rdd
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
USER rdd
`;

function docker(args: string[], input?: string, timeout = 900_000): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync("docker", args, { encoding: "utf8", input, timeout, maxBuffer: 64 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

/** Builds the image of an environment unless it exists. `undefined` when it is there, else the reason it could not be made. */
export function ensureImage(environment: LinuxEnvironment, tag: string = imageTag(environment)): string | undefined {
  if (docker(["image", "inspect", tag]).status === 0) return undefined;
  const built = docker(["build", "--platform", platformOf(environment.architecture), "--build-arg", `NODE_IMAGE=node:${environment.node}-slim`, "--build-arg", `BASE=${DISTRIBUTIONS[environment.distribution].base}`, "-t", tag, "-"], DOCKERFILE);
  return built.status === 0 ? undefined : `the image ${tag} could not be built: ${built.stderr.trim().split("\n").slice(-3).join(" ")}`;
}
