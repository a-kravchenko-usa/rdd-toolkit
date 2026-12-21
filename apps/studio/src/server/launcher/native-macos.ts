import { lstatSync, mkdirSync, renameSync, rmSync, rmdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { infoPlist, shimOf } from "./native.js";
import { bundleName } from "./name.js";
import { readOwnFile } from "./record.js";
import type { Tools } from "./tools.js";
import { stagedName } from "./writer.js";
import type { Build, Installed, NativeWriter } from "./writer.js";

// Story v2.2/005, plan PD-7 (form A, chosen by the spike): the macOS application bundle. A script and a property list made by this module, and an icon assembled by the system's tools.
// Nothing is signed. Files are writable by the user alone.

const PLIST = path.join("Contents", "Info.plist");
const SHIM = path.join("Contents", "MacOS", "launch");
const ICNS = path.join("Contents", "Resources", "icon.icns");
const SIZES = [16, 32, 128, 256, 512] as const;
/** Every built-in icon is this size; an uploaded one is at least 256. */
const LIMIT = 64 * 1024;

const exists = (file: string): boolean => {
  try {
    lstatSync(file);
    return true;
  } catch {
    return false;
  }
};

/** The pixel size of a PNG, from its header. */
export const pngSide = (bytes: Buffer): number => (bytes.length >= 24 ? bytes.readUInt32BE(16) : 0);

async function assemble(iconFile: string, work: string, tools: Tools): Promise<Buffer> {
  const source = readOwnFile(iconFile, 6 * 1024 * 1024);
  if (typeof source === "string") throw new Error("the icon cannot be read");
  const side = pngSide(source);
  const iconset = path.join(work, "icon.iconset");
  // nothing of an earlier conversion is assembled into this one
  rmSync(iconset, { recursive: true, force: true });
  mkdirSync(iconset, { recursive: true, mode: 0o700 });
  for (const size of SIZES) {
    for (const scale of [1, 2]) {
      if (size * scale > side) continue;
      const out = path.join(iconset, `icon_${String(size)}x${String(size)}${scale === 2 ? "@2x" : ""}.png`);
      if (!(await tools.run("sips", ["-z", String(size * scale), String(size * scale), iconFile, "--out", out]))) throw new Error("the icon could not be resized");
    }
  }
  const icns = path.join(work, "icon.icns");
  if (!(await tools.run("iconutil", ["-c", "icns", iconset, "-o", icns]))) throw new Error("the icon could not be assembled");
  const made = readOwnFile(icns, 16 * 1024 * 1024);
  if (typeof made === "string") throw new Error("the icon could not be assembled");
  return made;
}

export const macos: NativeWriter = {
  itemName: (name) => bundleName(name),

  async stage(build: Build, tools: Tools): Promise<string> {
    mkdirSync(build.work, { recursive: true, mode: 0o700 });
    const icon = await assemble(build.iconSource ?? build.iconFile, build.work, tools);
    const staged = path.join(build.folder, stagedName(build.record.id, ".app.staging"));
    mkdirSync(staged, { mode: 0o755 });
    try {
      for (const directory of ["Contents", path.join("Contents", "MacOS"), path.join("Contents", "Resources")]) mkdirSync(path.join(staged, directory), { mode: 0o755 });
      writeFileSync(path.join(staged, PLIST), infoPlist(build.record, build.iconDigest), { flag: "wx", mode: 0o644 });
      writeFileSync(path.join(staged, SHIM), shimOf(build.record, build.key), { flag: "wx", mode: 0o755 });
      writeFileSync(path.join(staged, ICNS), icon, { flag: "wx", mode: 0o644 });
    } catch (error) {
      rmSync(staged, { recursive: true, force: true });
      throw error;
    }
    return staged;
  },

  publish(staged: string, destination: string): boolean {
    // the name is claimed by making it: a rename would replace an empty folder that was there
    try {
      mkdirSync(destination, { mode: 0o755 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
      throw error;
    }
    try {
      renameSync(staged, destination);
    } catch (error) {
      try {
        rmdirSync(destination);
      } catch {
        // Something was put into it meanwhile: it is not Studio's to remove
      }
      throw error;
    }
    return true;
  },

  replace(staged: string, destination: string, aside: string): void {
    renameSync(destination, aside);
    try {
      renameSync(staged, destination);
    } catch (error) {
      renameSync(aside, destination);
      throw error;
    }
  },

  check(destination, build): Installed {
    let top;
    try {
      top = lstatSync(destination);
    } catch {
      return "missing";
    }
    if (!top.isDirectory()) return "altered";
    const same = (file: string, expected: string): boolean => {
      const found = readOwnFile(path.join(destination, file), LIMIT);
      return typeof found !== "string" && found.equals(Buffer.from(expected, "utf8"));
    };
    return same(PLIST, infoPlist(build.record, build.iconDigest)) && same(SHIM, shimOf(build.record, build.key)) && exists(path.join(destination, ICNS)) ? "present" : "altered";
  },

  ours(item: string, id: string): boolean {
    try {
      if (!lstatSync(item).isDirectory()) return false;
    } catch {
      return false;
    }
    const plist = readOwnFile(path.join(item, PLIST), LIMIT);
    return typeof plist !== "string" && plist.toString("utf8").includes(`<key>RDDLauncher</key>\n\t<string>1:${id}:`);
  },

  remove(item: string, id: string): boolean {
    if (!exists(item)) return true;
    if (!this.ours(item, id)) return false;
    rmSync(item, { recursive: true, force: true });
    return true;
  },
};
