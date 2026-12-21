import type { LauncherRecord } from "../../shared/launcher.js";
import type { Tools } from "./tools.js";

// Story v2.2/005: what a platform's native writer does. Every item is built under a hidden name in the one fixed folder and published without overwriting; an item is changed or removed
// only when it carries the marker of this launcher.

export interface Build {
  readonly record: LauncherRecord;
  readonly key: string;
  readonly iconDigest: string;
  /** The chosen icon, as the record folder keeps it. */
  readonly iconFile: string;
  /** The file the icon is assembled from, when it is not yet the record folder's own (a change of icon). */
  readonly iconSource?: string;
  /** A folder of the launcher's own for the conversion. */
  readonly work: string;
  readonly folder: string;
}

export type Installed = "present" | "missing" | "altered";

export interface NativeWriter {
  /** The file or bundle name for a launcher of this name. */
  itemName(name: string, id: string): string;
  /** Makes the whole item under a hidden name beside its place; its path. */
  stage(build: Build, tools: Tools): Promise<string>;
  /** Puts a staged item in its place; `false` when something is there, which is left as it is. */
  publish(staged: string, destination: string): boolean;
  /** Puts a staged item where this launcher's own item stands, which is kept aside at `aside` until the change is committed. */
  replace(staged: string, destination: string, aside: string): void;
  /** Whether the item at `destination` is exactly what Studio made for the record. */
  check(destination: string, build: Pick<Build, "record" | "key" | "iconDigest" | "iconFile">): Installed;
  /** Whether the item carries the marker of the launcher `id`. */
  ours(item: string, id: string): boolean;
  /** Removes an item that carries the marker of `id`; does nothing otherwise. Whether it is gone. */
  remove(item: string, id: string): boolean;
}

/** The hidden name of an item being made: it is never listed by the system and carries the launcher's identifier. */
export const stagedName = (id: string, suffix: string): string => `.rdd-${id}${suffix}`;
