import { execFile } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";

// Story v2.2/005, plan PD-14 (FR-027): the programs Studio runs for the launcher, and the only module that runs them. A closed table of absolute paths, a fixed argument list for each
// operation, no shell, a time limit, no standard stream. Image conversion gets an empty environment; the file manager's opener gets Studio's, like the browser opener. Every started
// program is ended with the instance.

export const TOOL_MS = 10_000;

export type Tool = "sips" | "iconutil" | "reveal";

const TABLE: Readonly<Partial<Record<NodeJS.Platform, Readonly<Partial<Record<Tool, string>>>>>> = {
  darwin: { sips: "/usr/bin/sips", iconutil: "/usr/bin/iconutil", reveal: "/usr/bin/open" },
  linux: { reveal: "/usr/bin/xdg-open" },
};

export class Tools {
  readonly #running = new Set<ChildProcess>();
  #ended = false;

  constructor(
    private readonly platform: NodeJS.Platform,
    /** Stands in for a program that is missing (a test). */
    private readonly exists: (executable: string) => boolean = existsSync,
  ) {}

  /** Whether every program the platform needs to make a launcher is there. */
  missing(): Tool | undefined {
    const needed: readonly Tool[] = this.platform === "darwin" ? ["sips", "iconutil"] : [];
    return needed.find((tool) => {
      const executable = TABLE[this.platform]?.[tool];
      return executable === undefined || !this.exists(executable);
    });
  }

  /** Runs one operation; whether it succeeded. */
  run(tool: Tool, args: readonly string[]): Promise<boolean> {
    const executable = TABLE[this.platform]?.[tool];
    if (this.#ended || executable === undefined) return Promise.resolve(false);
    const options = { timeout: TOOL_MS, shell: false, ...(tool === "reveal" ? {} : { env: {} }) } as const;
    return new Promise((resolve) => {
      const child = execFile(executable, [...args], options, (error) => {
        this.#running.delete(child);
        resolve(error === null);
      });
      this.#running.add(child);
    });
  }

  /** Ends whatever is running, and runs nothing more. */
  dispose(): void {
    this.#ended = true;
    for (const child of this.#running) child.kill("SIGKILL");
    this.#running.clear();
  }
}
