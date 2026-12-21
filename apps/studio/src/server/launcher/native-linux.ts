import { linkSync, lstatSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { desktopEntry } from "./native.js";
import { entryName } from "./name.js";
import { readOwnFile } from "./record.js";
import { stagedName } from "./writer.js";
import type { Build, Installed, NativeWriter } from "./writer.js";

// Story v2.2/005, plan PD-8: the Linux desktop entry in the user's application menu folder. It is published with an exclusive hard link, so that nothing is ever overwritten. No trust
// attribute is set and nothing is run.

const LIMIT = 64 * 1024;

const exists = (file: string): boolean => {
  try {
    lstatSync(file);
    return true;
  } catch {
    return false;
  }
};

export const linux: NativeWriter = {
  itemName: entryName,

  stage(build: Build): Promise<string> {
    const staged = path.join(build.folder, stagedName(build.record.id, ".tmp"));
    writeFileSync(staged, desktopEntry(build.record, build.key, build.iconFile, build.iconDigest), { flag: "wx", mode: 0o755 });
    return Promise.resolve(staged);
  },

  publish(staged: string, destination: string): boolean {
    try {
      linkSync(staged, destination);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw error;
    }
    unlinkSync(staged);
    return true;
  },

  replace(staged: string, destination: string, aside: string): void {
    // the old entry keeps a second name until the change is committed; the new one takes its place in one step
    linkSync(destination, aside);
    renameSync(staged, destination);
  },

  check(destination, build): Installed {
    if (!exists(destination)) return "missing";
    const found = readOwnFile(destination, LIMIT);
    return typeof found !== "string" && found.equals(Buffer.from(desktopEntry(build.record, build.key, build.iconFile, build.iconDigest), "utf8")) ? "present" : "altered";
  },

  ours(item: string, id: string): boolean {
    const found = readOwnFile(item, LIMIT);
    return typeof found !== "string" && found.toString("utf8").includes(`\nX-RDD-Launcher=1:${id}:`);
  },

  remove(item: string, id: string): boolean {
    if (!exists(item)) return true;
    if (!this.ours(item, id)) return false;
    rmSync(item, { force: true });
    return true;
  },
};
