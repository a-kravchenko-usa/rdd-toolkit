/** The patterns that agents auto-discover (plan section 1.2). Shared by the guards of this workspace. */
export const AUTO_DISCOVERED_FILE_NAMES: readonly string[] = [
  "agents.md",
  "agent.md",
  "claude.md",
  "claude.local.md",
  "gemini.md",
  "skill.md",
  "copilot-instructions.md",
  ".cursorrules",
  ".windsurfrules",
  ".clinerules",
];

export const AUTO_DISCOVERED_DIRECTORIES: readonly string[] = [
  ".claude",
  ".cursor",
  ".gemini",
  ".codex",
  ".github",
  ".agents",
  ".windsurf",
  ".roo",
  ".kiro",
  ".continue",
];

/** True when a stored path (relative, `/`-separated) would be loaded by an agent on its own. */
export function matchesAutoDiscovery(storedPath: string): boolean {
  const segments = storedPath.split("/");
  const fileName = (segments[segments.length - 1] ?? "").toLowerCase();
  if (AUTO_DISCOVERED_FILE_NAMES.includes(fileName) || fileName.endsWith(".mdc")) return true;
  return segments.slice(0, -1).some((segment) => AUTO_DISCOVERED_DIRECTORIES.includes(segment.toLowerCase()));
}

/** Why a stored path is not inert, or `undefined` when it is. */
export function inertnessViolation(storedPath: string): string | undefined {
  const segments = storedPath.split("/");
  if (!storedPath.endsWith(".resource")) return "does not end in .resource";
  if (segments.some((segment) => segment.startsWith("."))) return "has a segment that starts with a dot";
  if (matchesAutoDiscovery(storedPath)) return "matches an auto-discovery pattern";
  return undefined;
}
