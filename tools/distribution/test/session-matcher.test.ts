import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { namesPath, processTable, projectFragments } from "../src/session-run.js";
import { ownRoot, removeOwnRoots } from "./support/own-root.js";

// Story v2/012, slice 9 (approved correction): the way the continuous-session check recognizes a process that names the project. `ps` prints every non-ASCII byte of a command line
// in its `M-` notation, and the roots of this suite are named with non-ASCII characters on purpose, so the literal path alone never matches; the unique ASCII fragment does,
// and it matches the controlled leftover without matching an unrelated process (not a process of another root, nor another folder of the same root).

afterAll(() => removeOwnRoots());

describe("recognizing the project in a process listing", () => {
  it("finds the controlled leftover by its ASCII fragment, which the literal path alone cannot, and matches no unrelated process", async () => {
    const mine = path.join(ownRoot("matcher-a"), "project");
    const other = path.join(ownRoot("matcher-b"), "project");
    const sibling = path.join(path.dirname(mine), "second-project");
    for (const directory of [mine, other, sibling]) mkdirSync(directory);
    const started = [mine, other, sibling].map((directory, index) => spawn("/bin/sh", ["-c", `sleep ${String(310 + index)}; : ${directory}`], { stdio: "ignore", detached: true }));
    try {
      await new Promise((resolve) => setTimeout(resolve, 500));
      const table = processTable().filter((candidate) => candidate.command.includes("sleep 31"));
      const named = (directory: string): number[] => table.filter((candidate) => namesPath(candidate, projectFragments(directory))).map((candidate) => candidate.pid);
      const shells = started.map((child) => child.pid);
      // The controlled leftover is found, exactly once, and it is the shell that was started for this project.
      expect(named(mine)).toEqual([shells[0]]);
      // The other root's process and the same root's other folder are not matched by this project's fragments.
      expect(named(other)).toEqual([shells[1]]);
      expect(named(sibling)).toEqual([shells[2]]);
      // The literal path alone is blind to the process (what the first version of the check did).
      expect(table.some((candidate) => candidate.command.includes(mine))).toBe(false);
      // No ordinary process of the machine matches.
      expect(processTable().filter((candidate) => namesPath(candidate, projectFragments(mine))).map((candidate) => candidate.pid)).toEqual([shells[0]]);
    } finally {
      for (const child of started) {
        try {
          if (child.pid !== undefined) process.kill(-child.pid, "SIGKILL");
        } catch {
          // Gone already.
        }
      }
    }
  });

  it("gives the literal path only when the parent folder's name has no unique ASCII suffix", () => {
    expect(projectFragments("/work/project")).toEqual(["/work/project"]);
    expect(projectFragments("/tmp/rdd x ü é 日本 AbC123/project")).toEqual(["/tmp/rdd x ü é 日本 AbC123/project", "AbC123/project"]);
  });
});
