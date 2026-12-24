import { readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** One file per user and computer: a run in another working copy shares the same processor. */
export const RUN_LOCK = path.join(os.tmpdir(), "rdd-toolkit-test-run.lock");

function running(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

/**
 * Lets one recorded test run at a time work on this computer (TEST_METHODOLOGY.md, "Computer load"): the worker limit of a run counts only
 * for itself, so two runs side by side would take the cores that must stay free. Returns the release; throws while another run is active.
 * A file left behind by a run that no longer exists is taken over.
 */
export function acquireRunLock(file = RUN_LOCK, isRunning: (pid: number) => boolean = running): () => void {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      writeFileSync(file, `${String(process.pid)}\n`, { flag: "wx" });
      return () => rmSync(file, { force: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    }
    const holder = Number.parseInt(readFileSync(file, "utf8"), 10);
    if (Number.isInteger(holder) && isRunning(holder)) {
      throw new Error(`Another test run is active on this computer (process ${String(holder)}). Wait for it to end: two runs side by side would take the processor cores that must stay free. Nothing was executed.`);
    }
    rmSync(file, { force: true });
  }
  throw new Error(`Another test run started at the same moment (${file}). Nothing was executed.`);
}
