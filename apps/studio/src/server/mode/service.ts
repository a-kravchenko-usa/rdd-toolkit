import { DEFAULT_MODE, type Mode } from "../../shared/mode.js";
import { readModeFile, writeModeFile } from "./file.js";

// Story v3.2/002 (plan 4.5, 5.1; FR-008, FR-059, FR-060): the presentation that this instance's pages open in: the user's last choice, in whichever Studio it was made. The file is read for each page
// that is served and written on a choice alone. A page that is open is never told of a choice made elsewhere: it would be rearranged in the middle of work, so nothing looks at the file in between.

export class ModeService {
  /** A choice that could not be written: this instance's pages have it until one is, or until it stops. */
  #kept: Mode | undefined;

  constructor(private readonly folder: string) {}

  /** What the next page is served in; the world for a missing file and for one that Studio does not recognize. */
  current(): Mode {
    if (this.#kept !== undefined) return this.#kept;
    const found = readModeFile(this.folder);
    return found.status === "own" ? found.word : DEFAULT_MODE;
  }

  /** The user's choice: true when it is remembered. */
  choose(mode: Mode): boolean {
    const remembered = writeModeFile(this.folder, mode);
    this.#kept = remembered ? undefined : mode;
    return remembered;
  }
}
