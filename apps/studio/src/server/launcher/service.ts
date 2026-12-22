import crypto from "node:crypto";
import { existsSync, lstatSync, realpathSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { launcherName, parseLauncherRecord, recordedPath } from "../../shared/launcher.js";
import type { IconChoice, LauncherRecord, NameRefusal } from "../../shared/launcher.js";
import { LAUNCH_ENTRY, builtinIcon } from "./assets.js";
import { folderState, launcherFolder, makeFolder, removeMadeFolder } from "./folder.js";
import type { FolderState } from "./folder.js";
import { locations, machine } from "./locations.js";
import type { Locations, Machine } from "./locations.js";
import { linux } from "./native-linux.js";
import { macos } from "./native-macos.js";
import { nodeToRecord } from "./node-path.js";
import { checkPng } from "./png.js";
import { ICON_FILE, NEW_ICON_FILE, WORK_FOLDER, claimRecordFolder, commitNewIcon, finishCreating, publishRecord, readCreating, readLauncherRecord, readOwnFile, recordDigest, recordFolder, removeNewIcon, removeRecordFolder, removeWorkFolder, replaceRecord, restoreRecordFolder, rootKey, snapshotRecordFolder, writeCreating, writeIcon, writeNewIcon } from "./record.js";
import { recoverChange } from "./recovery.js";
import { ICON_LIMIT, iconDigest, readState } from "./state.js";
import type { AttentionReason } from "./state.js";
import { Tools } from "./tools.js";
import { stagedName } from "./writer.js";
import type { NativeWriter } from "./writer.js";

// Story v2.2/005, plan PD-9, PD-13, PD-16 (FR-001 to FR-008, FR-013, FR-028): the launcher of this project as Studio's page sees and makes it. One operation at a time. Creation
// completes or leaves nothing it made, never overwrites, and reports success only after the launcher was read back from the disk.

export type UnavailableReason = "platform" | "session" | "tool";

/** The state of the launcher in the words the page is told. `place` is the one folder, as the user knows it. */
export type LauncherView =
  | { readonly state: "unavailable"; readonly reason: UnavailableReason; readonly place: string }
  | { readonly state: "none"; readonly place: string }
  | { readonly state: "working"; readonly place: string }
  | { readonly state: "present"; readonly place: string; readonly name: string; readonly icon: IconChoice; readonly created: string }
  | { readonly state: "attention"; readonly place: string; readonly reason: AttentionReason; readonly name?: string; readonly icon?: IconChoice; readonly created?: string };

export type CreateRefusal = "name-empty" | "name-too-long" | "name-control" | "icon" | "exists" | "already" | "parent-absent" | "link" | "not-writable" | UnavailableReason | "busy";

/** What a change of the launcher that exists came to. `detail` says what was done with the item on a removal. */
export type ChangeResult =
  | { readonly outcome: "done"; readonly detail?: "removed" | "left" | "missing" }
  | { readonly outcome: "refused"; readonly reason: CreateRefusal | "not-present" | "missing" | "confirm" }
  | { readonly outcome: "failed" };

export type CreateResult = { readonly outcome: "done"; readonly madeFolder: boolean } | { readonly outcome: "refused"; readonly reason: CreateRefusal } | { readonly outcome: "failed" };

/** The steps of a creation, at which a test can make it fail or end it abruptly. */
export type CreationStep = "folder" | "claim" | "creating" | "icon" | "stage" | "publish" | "verify" | "record";

export interface LauncherServiceOptions {
  /** The project's canonical root. */
  readonly root: string;
  /** Opens the re-entry channel, once a launcher exists. */
  readonly openChannel: () => Promise<void>;
  /** Closes it, once no launcher exists any more. */
  readonly closeChannel?: (() => void) | undefined;
  readonly locations?: Locations | undefined;
  readonly machine?: Partial<Machine> | undefined;
  /** The launch entry a launcher runs; the installed Toolkit's by default. */
  readonly toolkit?: string | undefined;
  /** Test seam: `true` makes a step fail; `"abandon"` ends the attempt there as a killed process would. */
  readonly fail?: ((step: CreationStep) => boolean | "abandon") | undefined;
  readonly tools?: Tools | undefined;
  readonly today?: (() => string) | undefined;
}

const NAME_REFUSALS: Readonly<Record<NameRefusal, CreateRefusal>> = { empty: "name-empty", "too-long": "name-too-long", control: "name-control" };

const localDate = (): string => {
  const now = new Date();
  return `${String(now.getFullYear())}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const present = (file: string): boolean => {
  try {
    lstatSync(file);
    return true;
  } catch {
    return false;
  }
};

class Abandoned extends Error {}

export class LauncherService {
  readonly #options: LauncherServiceOptions;
  readonly #machine: Machine;
  readonly #locations: Locations;
  readonly #tools: Tools;
  readonly #writer: NativeWriter;
  readonly #key: string;
  readonly #listeners = new Set<(view: LauncherView) => void>();
  #working = false;

  constructor(options: LauncherServiceOptions) {
    this.#options = options;
    this.#machine = machine(options.machine);
    this.#locations = options.locations ?? locations({ platform: this.#machine.platform, home: this.#machine.home });
    this.#tools = options.tools ?? new Tools(this.#machine.platform);
    this.#writer = this.#machine.platform === "darwin" ? macos : linux;
    this.#key = rootKey(options.root);
  }

  get folder(): string {
    return launcherFolder(this.#machine.platform, this.#machine.dataHome, this.#machine.home);
  }

  get #place(): string {
    const home = `${this.#machine.home}/`;
    return this.folder.startsWith(home) ? `~/${this.folder.slice(home.length)}` : this.folder;
  }

  #unsupported(): UnavailableReason | undefined {
    const { platform, arch, graphical } = this.#machine;
    if (!((platform === "darwin" && arch === "arm64") || (platform === "linux" && (arch === "x64" || arch === "arm64")))) return "platform";
    if (platform === "linux" && !graphical) return "session";
    if (this.#tools.missing() !== undefined || !existsSync(this.#options.toolkit ?? LAUNCH_ENTRY)) return "tool";
    return undefined;
  }

  /** A change that was interrupted is finished or undone before anything is said of the launcher. */
  #recover(): void {
    const store = recordFolder(this.#locations.records, this.#key);
    const read = readLauncherRecord(this.#locations.records, this.#key);
    if (read.status === "record" && read.record.root === this.#options.root) recoverChange({ store, folder: this.folder, key: this.#key, record: read.record, writer: this.#writer });
  }

  #reading() {
    return readState({ records: this.#locations.records, key: this.#key, root: this.#options.root, folder: this.folder, writer: this.#writer });
  }

  view(): LauncherView {
    const place = this.#place;
    if (this.#working) return { state: "working", place };
    try {
      this.#recover();
    } catch {
      // What cannot be recovered now is read as it is
    }
    const read = this.#reading();
    const details = (record: LauncherRecord) => ({ name: record.name, icon: record.icon, created: record.created });
    if (read.state === "none") {
      const reason = this.#unsupported();
      return reason === undefined ? { state: "none", place } : { state: "unavailable", reason, place };
    }
    if (read.state === "present") return { state: "present", place, ...details(read.record) };
    return { state: "attention", reason: read.reason, place, ...(read.record === undefined ? {} : details(read.record)) };
  }

  /** Is told the state after every change this service makes. */
  subscribe(listener: (view: LauncherView) => void): () => void {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  }

  #changed(): void {
    const view = this.view();
    for (const listener of [...this.#listeners]) listener(view);
  }

  /** The launcher's icon as the record keeps it, for the page to draw an uploaded one. */
  iconBytes(): Buffer | undefined {
    const bytes = readOwnFile(path.join(recordFolder(this.#locations.records, this.#key), ICON_FILE), ICON_LIMIT);
    return typeof bytes === "string" ? undefined : bytes;
  }

  /** `uploaded`: the bytes of an uploaded icon, already judged; judged again here, since nothing else may reach the system's tools. */
  /** One operation at a time; every page is told that one is under way, and then what is true. */
  async #operate<Result>(run: () => Promise<Result>, busy: Result, failed: Result): Promise<Result> {
    if (this.#working) return busy;
    this.#working = true;
    this.#changed();
    try {
      this.#recover();
      return await run();
    } catch {
      return failed;
    } finally {
      this.#working = false;
      this.#changed();
    }
  }

  create(request: { readonly name: string; readonly icon: IconChoice; readonly uploaded?: Buffer }): Promise<CreateResult> {
    return this.#operate<CreateResult>(() => this.#create(request), { outcome: "refused", reason: "busy" }, { outcome: "failed" });
  }

  /**
   * Creating again where the launcher there was needs attention: its record is cleared first (a changed item is left where it is), then one is made as any other. When none
   * is made, the record and its icon copy are put back as they were (NFR-2), so the launcher is shown as before; a channel with no record left behind it is closed (P-4).
   */
  createAgain(request: { readonly name: string; readonly icon: IconChoice; readonly uploaded?: Buffer }): Promise<CreateResult> {
    return this.#operate<CreateResult>(
      async () => {
        const read = this.#reading();
        if (read.state === "present") return { outcome: "refused", reason: "already" };
        // nothing is given up for a name or an icon that would be refused
        const named = launcherName(request.name);
        if (!("name" in named)) return { outcome: "refused", reason: NAME_REFUSALS[named.refused] };
        if (request.icon.kind === "upload" ? request.uploaded === undefined : builtinIcon(request.icon) === undefined) return { outcome: "refused", reason: "icon" };
        const unsupported = this.#unsupported();
        if (unsupported !== undefined) return { outcome: "refused", reason: unsupported };
        // an outdated launcher is repaired, not left behind for another; one whose record cannot be read at all (another format) has nothing to repair from
        if (read.state === "attention" && read.reason === "outdated" && read.record !== undefined) return { outcome: "refused", reason: "already" };
        // an item that stays (changed, or not known to be Studio's) keeps its name: said before the record is given up
        if (read.state === "attention" && read.reason !== "unfinished" && present(path.join(this.folder, this.#writer.itemName(named.name, "")))) return { outcome: "refused", reason: "exists" };
        if (read.state !== "attention" || read.reason === "unfinished") return this.#create(request);
        const store = recordFolder(this.#locations.records, this.#key);
        const previous = snapshotRecordFolder(store, ICON_LIMIT);
        this.#forget();
        let result: CreateResult = { outcome: "failed" };
        try {
          result = await this.#create(request);
        } finally {
          if (result.outcome !== "done") {
            restoreRecordFolder(this.#locations.records, this.#key, previous);
            if (this.#reading().state === "none") this.#options.closeChannel?.();
          }
        }
        return result;
      },
      { outcome: "refused", reason: "busy" },
      { outcome: "failed" },
    );
  }

  #change(run: () => Promise<ChangeResult>): Promise<ChangeResult> {
    return this.#operate<ChangeResult>(run, { outcome: "refused", reason: "busy" }, { outcome: "failed" });
  }

  renameTo(name: string): Promise<ChangeResult> {
    return this.#change(async () => {
      const read = this.#reading();
      if (read.state !== "present") return { outcome: "refused", reason: "not-present" };
      const named = launcherName(name);
      if (!("name" in named)) return { outcome: "refused", reason: NAME_REFUSALS[named.refused] };
      return this.#rebuild(read.record, { ...read.record, name: named.name, item: this.#writer.itemName(named.name, read.record.id) });
    });
  }

  changeIcon(icon: IconChoice, uploaded?: Buffer): Promise<ChangeResult> {
    return this.#change(async () => {
      const read = this.#reading();
      if (read.state !== "present") return { outcome: "refused", reason: "not-present" };
      const bytes = icon.kind === "upload" ? (uploaded !== undefined && checkPng(uploaded).ok ? uploaded : undefined) : builtinIcon(icon);
      if (bytes === undefined) return { outcome: "refused", reason: "icon" };
      return this.#rebuild(read.record, { ...read.record, icon }, bytes);
    });
  }

  /** Rewrites an outdated launcher from what this Studio knows now, with the same name and icon. */
  repair(): Promise<ChangeResult> {
    return this.#change(async () => {
      const read = this.#reading();
      if (read.state !== "attention" || read.reason !== "outdated" || read.record === undefined) return { outcome: "refused", reason: "not-present" };
      const unsupported = this.#unsupported();
      if (unsupported !== undefined) return { outcome: "refused", reason: unsupported };
      const node = nodeToRecord(process.execPath);
      const kept = Object.fromEntries(Object.entries(read.record).filter(([key]) => key !== "nodeMajor")) as Omit<LauncherRecord, "nodeMajor">;
      return this.#rebuild(read.record, { ...kept, node: node.node, ...(node.nodeMajor === undefined ? {} : { nodeMajor: node.nodeMajor }), toolkit: realpathSync(this.#options.toolkit ?? LAUNCH_ENTRY), path: recordedPath(this.#machine.path) });
    });
  }

  /** Shows the launcher in the system's file manager. */
  reveal(): Promise<ChangeResult> {
    return this.#change(async () => {
      const read = this.#reading();
      if (read.state === "none" || read.record === undefined) return { outcome: "refused", reason: "missing" };
      const item = path.join(this.folder, read.record.item);
      if (!present(item)) return { outcome: "refused", reason: "missing" };
      return (await this.#tools.run("reveal", this.#machine.platform === "darwin" ? ["-R", item] : [this.folder])) ? { outcome: "done" } : { outcome: "failed" };
    });
  }

  /** Clears the record of a launcher that needs attention. Nothing else is touched, except what an unfinished creation left, which is Studio's own. */
  forget(): Promise<ChangeResult> {
    return this.#change(async () => {
      const read = this.#reading();
      if (read.state !== "attention") return { outcome: "refused", reason: "not-present" };
      this.#forget();
      this.#options.closeChannel?.();
      return { outcome: "done" };
    });
  }

  #forget(): void {
    const store = recordFolder(this.#locations.records, this.#key);
    const read = this.#reading();
    if (read.state === "attention" && read.reason === "unfinished") this.#clearUnfinished(store);
    else removeRecordFolder(store);
  }

  /** Deletes only what Studio made: the item when it is exactly what the record says (a changed one is left and reported), then the icon and the record. */
  remove(confirmed: boolean): Promise<ChangeResult> {
    return this.#change(async () => {
      if (!confirmed) return { outcome: "refused", reason: "confirm" };
      const read = this.#reading();
      if (read.state === "none") return { outcome: "refused", reason: "not-present" };
      const store = recordFolder(this.#locations.records, this.#key);
      let detail: "removed" | "left" | "missing" = "left";
      if (read.record !== undefined) {
        const item = path.join(this.folder, read.record.item);
        const icon = readOwnFile(path.join(store, ICON_FILE), ICON_LIMIT);
        const found = this.#writer.check(item, { record: read.record, key: this.#key, iconDigest: typeof icon === "string" ? "" : iconDigest(icon), iconFile: path.join(store, ICON_FILE) });
        if (found === "missing") detail = "missing";
        else if (found === "present" && this.#writer.remove(item, read.record.id)) detail = "removed";
      }
      this.#forget();
      this.#options.closeChannel?.();
      return { outcome: "done", detail };
    });
  }

  /**
   * Makes the whole new item, puts it in place and only then lets the old one go (PD-9). Only for an item that is exactly what its record says. The record is written after the new
   * item was read back; until then every step can be undone, and an interruption is recovered from the disk.
   */
  async #rebuild(current: LauncherRecord, next: LauncherRecord, newIcon?: Buffer): Promise<ChangeResult> {
    const folder = this.folder;
    const store = recordFolder(this.#locations.records, this.#key);
    const iconFile = path.join(store, ICON_FILE);
    const old = readOwnFile(iconFile, ICON_LIMIT);
    if (typeof old === "string") return { outcome: "failed" };
    const item = path.join(folder, current.item);
    if (this.#writer.check(item, { record: current, key: this.#key, iconDigest: iconDigest(old), iconFile }) !== "present") return { outcome: "refused", reason: "not-present" };
    if (parseLauncherRecord(JSON.stringify(next)).status !== "record") return { outcome: "failed" };
    const destination = path.join(folder, next.item);
    // a change of letter case alone is the same file where the system does not tell them apart
    const inPlace = next.item.toLowerCase() === current.item.toLowerCase();
    // on a volume that tells letter case apart, such a name can also be another item's, which is never written over
    const another = inPlace && next.item !== current.item && present(destination) && lstatSync(destination).ino !== lstatSync(item).ino;
    if (another || (!inPlace && present(destination))) return { outcome: "refused", reason: "exists" };
    const aside = path.join(folder, stagedName(current.id, ".old"));
    const bytes = newIcon ?? old;
    const build = { record: next, key: this.#key, iconDigest: iconDigest(bytes), iconFile, ...(newIcon === undefined ? {} : { iconSource: path.join(store, NEW_ICON_FILE) }), work: path.join(store, WORK_FOLDER), folder };
    let staged: string | undefined;
    let swapped = false;
    let published = false;
    let committed = false;
    try {
      this.#step("creating");
      finishCreating(store);
      writeCreating(store, { id: current.id, item: next.item, previous: current.item, ...(recordDigest(next) === recordDigest(current) ? {} : { commits: recordDigest(next) }) });
      this.#step("icon");
      if (newIcon !== undefined) writeNewIcon(store, newIcon);
      this.#step("stage");
      staged = await this.#writer.stage(build, this.#tools);
      this.#step("publish");
      if (inPlace) {
        this.#writer.replace(staged, item, aside);
        swapped = true;
        if (next.item !== current.item) renameSync(item, destination);
      } else if (!this.#writer.publish(staged, destination)) {
        rmSync(staged, { recursive: true, force: true });
        removeNewIcon(store);
        finishCreating(store);
        return { outcome: "refused", reason: "exists" };
      } else published = true;
      staged = undefined;
      this.#step("verify");
      if (this.#writer.check(destination, build) !== "present") throw new Error("the launcher is not as it was made");
      this.#step("record");
      replaceRecord(store, next);
      committed = true;
      if (newIcon !== undefined) commitNewIcon(store);
      if (swapped) this.#writer.remove(aside, current.id);
      else this.#writer.remove(item, current.id);
      finishCreating(store);
      removeWorkFolder(store);
      return { outcome: "done" };
    } catch (error) {
      if (error instanceof Abandoned) return { outcome: "failed" };
      // once the record says the new item, what is left to tidy is left to the recovery
      if (committed) return { outcome: "done" };
      if (staged !== undefined) rmSync(staged, { recursive: true, force: true });
      if (published) this.#writer.remove(destination, current.id);
      if (swapped && this.#writer.remove(destination, current.id)) renameSync(aside, item);
      // the old item stands: what was kept of it is not needed (and is kept when it could not be put back)
      else if (!swapped) this.#writer.remove(aside, current.id);
      removeNewIcon(store);
      removeWorkFolder(store);
      finishCreating(store);
      return { outcome: "failed" };
    }
  }

  #step(step: CreationStep): void {
    const outcome = this.#options.fail?.(step);
    if (outcome === "abandon") throw new Abandoned(step);
    if (outcome === true) throw new Error(`failed at ${step}`);
  }

  async #create(request: { readonly name: string; readonly icon: IconChoice; readonly uploaded?: Buffer }): Promise<CreateResult> {
    const refused = (reason: CreateRefusal): CreateResult => ({ outcome: "refused", reason });
    const unsupported = this.#unsupported();
    if (unsupported !== undefined) return refused(unsupported);
    const named = launcherName(request.name);
    if (!("name" in named)) return refused(NAME_REFUSALS[named.refused]);
    const uploaded = request.icon.kind === "upload" && request.uploaded !== undefined && checkPng(request.uploaded).ok ? request.uploaded : undefined;
    const icon = request.icon.kind === "upload" ? uploaded : builtinIcon(request.icon);
    if (icon === undefined) return refused("icon");

    const read = this.#reading();
    // only an unfinished attempt may be made again here; anything else is a launcher there already is
    if (read.state !== "none" && !(read.state === "attention" && read.reason === "unfinished")) return refused("already");
    const folder = this.folder;
    const found: FolderState = folderState(folder);
    if (found === "parent-absent" || found === "link" || found === "not-writable") return refused(found);

    const store = recordFolder(this.#locations.records, this.#key);
    if (read.state === "attention") this.#clearUnfinished(store);

    const id = crypto.randomBytes(16).toString("hex");
    const item = this.#writer.itemName(named.name, id);
    const destination = path.join(folder, item);
    let madeFolder = false;
    let claimed = false;
    let staged: string | undefined;
    let published = false;
    const undo = (): void => {
      if (published) this.#writer.remove(destination, id);
      if (staged !== undefined) rmSync(staged, { recursive: true, force: true });
      if (claimed) removeRecordFolder(store);
      if (madeFolder) removeMadeFolder(folder);
    };
    try {
      if (found === "absent") {
        this.#step("folder");
        makeFolder(folder);
        madeFolder = true;
      }
      if (present(destination)) {
        undo();
        return refused("exists");
      }
      this.#step("claim");
      claimed = claimRecordFolder(this.#locations.records, this.#key);
      if (!claimed) {
        undo();
        return refused("already");
      }
      this.#step("creating");
      writeCreating(store, { id, item });
      this.#step("icon");
      writeIcon(store, icon);
      const node = nodeToRecord(process.execPath);
      const record: LauncherRecord = {
        format: 1,
        id,
        root: this.#options.root,
        name: named.name,
        icon: request.icon,
        item,
        node: node.node,
        ...(node.nodeMajor === undefined ? {} : { nodeMajor: node.nodeMajor }),
        toolkit: realpathSync(this.#options.toolkit ?? LAUNCH_ENTRY),
        path: recordedPath(this.#machine.path),
        created: (this.#options.today ?? localDate)(),
      };
      // what is written must be what a reader accepts
      if (parseLauncherRecord(JSON.stringify(record)).status !== "record") throw new Error("the record would not be readable");
      const build = { record, key: this.#key, iconDigest: iconDigest(icon), iconFile: path.join(store, ICON_FILE), work: path.join(store, WORK_FOLDER), folder };
      this.#step("stage");
      staged = await this.#writer.stage(build, this.#tools);
      this.#step("publish");
      if (!this.#writer.publish(staged, destination)) {
        undo();
        return refused("exists");
      }
      staged = undefined;
      published = true;
      this.#step("verify");
      if (this.#writer.check(destination, build) !== "present") throw new Error("the launcher is not as it was made");
      this.#step("record");
      publishRecord(store, record);
      finishCreating(store);
      removeWorkFolder(store);
    } catch (error) {
      if (!(error instanceof Abandoned)) undo();
      return { outcome: "failed" };
    }
    await this.#options.openChannel();
    return { outcome: "done", madeFolder };
  }

  /** Removes what an interrupted creation left, by its marker: the published item and the staged one only when they are that launcher's. */
  #clearUnfinished(store: string): void {
    const creating = readCreating(store);
    if (creating !== undefined && creating !== "unknown") {
      this.#writer.remove(path.join(this.folder, creating.item), creating.id);
      for (const suffix of [".app.staging", ".tmp"]) rmSync(path.join(this.folder, stagedName(creating.id, suffix)), { recursive: true, force: true });
    }
    removeRecordFolder(store);
  }

  dispose(): void {
    this.#tools.dispose();
    this.#listeners.clear();
  }
}
