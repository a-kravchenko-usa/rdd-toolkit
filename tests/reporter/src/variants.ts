/**
 * The Linux variants of a recorded test identity (Story v2.2/004, plan §5). A Linux result is recorded under the identity of the
 * macOS test with the variant in front, so that results of different platforms, architectures and Node.js versions never overwrite
 * each other (`TEST_METHODOLOGY.md` §8.2):
 *
 *   `[linux-arm64] packages/core::test/x.test.ts::suite > title`
 *
 * Each variant names the evidence tier it belongs to (plan §8.1). A variant never states more than it ran: `linux-x64-emulated` is an
 * x64 userland under emulation on an arm64 kernel, and only `linux-x64` and `linux-arm64-ci` are native.
 */
export interface Variant {
  readonly name: string;
  readonly tier: "V1" | "V2" | "V3";
  readonly architecture: "arm64" | "x64";
  readonly node: string;
  /** The Docker platform a local run uses; absent for variants that exist only on the CI runners. */
  readonly platform?: "linux/arm64" | "linux/amd64";
  /** An image of the installed-package verification (`tools/distribution`, `verify-linux`) instead of the official Node.js image: stock Ubuntu 24.04 with Git, `ps` and Node.js, no compiler. */
  readonly image?: string;
  /** The user the suites run as in `image` (the official image has `node`). */
  readonly user?: string;
  readonly description: string;
}

export const VARIANTS: readonly Variant[] = [
  { name: "linux-arm64", tier: "V1", architecture: "arm64", node: "22.12.0", platform: "linux/arm64", description: "Debian 12 container on the arm64 kernel of the Docker VM, Node.js 22.12.0" },
  { name: "linux-arm64-node20", tier: "V1", architecture: "arm64", node: "20.19.0", platform: "linux/arm64", description: "the same, Node.js 20.19.0" },
  { name: "linux-arm64-node24", tier: "V1", architecture: "arm64", node: "24.22.2", platform: "linux/arm64", description: "the same, Node.js 24.22.2" },
  { name: "linux-x64-emulated", tier: "V2", architecture: "x64", node: "22.12.0", platform: "linux/amd64", description: "Debian 12 x64 container under emulation on the arm64 kernel, Node.js 22.12.0" },
  { name: "linux-ubuntu-arm64", tier: "V1", architecture: "arm64", node: "22.12.0", platform: "linux/arm64", image: "rdd-linux-ubuntu-24.04-arm64-node22.12.0", user: "rdd", description: "Ubuntu 24.04 container on the arm64 kernel of the Docker VM, Node.js 22.12.0 (the report-channel suites only, AC-013)" },
  { name: "linux-x64", tier: "V3", architecture: "x64", node: "22.12.0", description: "native x64 on a hosted CI runner (ubuntu-24.04), Node.js 22.12.0" },
  { name: "linux-arm64-ci", tier: "V3", architecture: "arm64", node: "22.12.0", description: "native arm64 on a hosted CI runner (ubuntu-24.04-arm), Node.js 22.12.0" },
];

export function findVariant(name: string): Variant {
  const found = VARIANTS.find((variant) => variant.name === name);
  if (!found) throw new Error(`Unknown variant "${name}". Known: ${VARIANTS.map((variant) => variant.name).join(", ")}`);
  return found;
}

/** The identity under which a variant's result is recorded. */
export function variantTestId(variant: string, testId: string): string {
  return `[${variant}] ${testId}`;
}
