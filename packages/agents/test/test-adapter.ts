import type { AgentAdapter } from "../src/index.js";

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

/**
 * A test-only adapter (FR-002, AC-001). It is never part of the shipped registry: tests supply
 * it through the `adapters` seam. It installs a fixed, methodology-independent pair of files so
 * that anything it takes part in works for any conforming adapter, not just Claude Code.
 */
export function testAdapter(id = "test-agent", overrides: Partial<AgentAdapter> = {}): AgentAdapter {
  return {
    id,
    displayName: `Test ${id}`,
    executable: id,
    contribute: () => ({
      directories: [`.${id}`, `.${id}/commands`],
      files: [{ path: `.${id}/commands/one.md`, kind: "skill", content: bytes(`one ${id}\n`) }],
    }),
    invocation: {
      fixedArguments: ["--interactive"],
      promptPrefix: ["--prompt"],
      commandPrompt: (command, text) => (text === "" ? `run ${command}` : `run ${command}: ${text}`),
      refusePrompt: () => undefined,
    },
    ...overrides,
  };
}
