import { execFileSync } from "node:child_process";

// What a browser test must not leave behind: a process it started, directly or through Studio or a browser. Reported, never signalled.

/** The commands of the live descendants of this process. */
export function descendants(): string[] {
  const rows = execFileSync("/bin/ps", ["-axo", "pid=,ppid=,state=,command="], { encoding: "utf8" })
    .split("\n")
    .map((line) => /^\s*(\d+)\s+(\d+)\s+(\S+)\s+(.*)$/.exec(line))
    .filter((match): match is RegExpExecArray => match !== null)
    .map((match) => ({ pid: Number(match[1]), parent: Number(match[2]), state: match[3] ?? "", command: match[4] ?? "" }));
  const found = new Set<number>([process.pid]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const row of rows) {
      if (found.has(row.parent) && !found.has(row.pid)) {
        found.add(row.pid);
        grew = true;
      }
    }
  }
  return rows.filter((row) => row.pid !== process.pid && found.has(row.pid) && !row.state.startsWith("Z") && !row.command.startsWith("/bin/ps ") && row.command !== "(ps)").map((row) => row.command);
}

/** Waits up to `withinMs` for every descendant that is not in `before` to be gone, and answers those that remain. */
export async function leftBehind(before: readonly string[], withinMs = 10_000): Promise<string[]> {
  const deadline = Date.now() + withinMs;
  for (;;) {
    const remaining = descendants();
    for (const known of before) {
      const at = remaining.indexOf(known);
      if (at !== -1) remaining.splice(at, 1);
    }
    if (remaining.length === 0 || Date.now() > deadline) return remaining;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}
