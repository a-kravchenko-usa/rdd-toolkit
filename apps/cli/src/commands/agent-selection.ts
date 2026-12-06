import { RddFailure } from "@rdd-toolkit/core";

/**
 * FR-008: parses the value of `--agent`, a comma-separated list of integration ids, against
 * the registered ids. Every defect is a usage error that names its cause; the value is never
 * trimmed or case-folded, so `Claude-Code` and ` claude-code` are unknown ids. The CLI's rule
 * that an option cannot repeat, and its message for a missing value, are enforced earlier.
 */
export function parseAgentSelection(value: string, supportedIds: readonly string[]): string[] {
  if (value === "") throw new RddFailure("usage", 'option "--agent" requires at least one integration id');
  const ids = value.split(",");
  if (ids.includes("")) throw new RddFailure("usage", 'option "--agent" contains an empty integration id');
  const selected: string[] = [];
  for (const id of ids) {
    if (!supportedIds.includes(id)) {
      throw new RddFailure("usage", `unknown integration id ${JSON.stringify(id)}; supported: ${supportedIds.join(", ")}`);
    }
    if (selected.includes(id)) throw new RddFailure("usage", `integration id ${JSON.stringify(id)} was specified more than once`);
    selected.push(id);
  }
  return selected;
}
