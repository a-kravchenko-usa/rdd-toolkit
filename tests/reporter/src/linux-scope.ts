/**
 * The workspaces a Linux run covers when none is named (plan §8.1): the four whose code touches the operating system. The other
 * workspaces' suites do not depend on the platform, and `tests/browser` needs the real browsers of a desktop (tier V4), so none of
 * them is repeated on Linux.
 */
export const LINUX_SCOPE: readonly string[] = ["apps/cli", "apps/studio", "packages/agents", "packages/core"];
