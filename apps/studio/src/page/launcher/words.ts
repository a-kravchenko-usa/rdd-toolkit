import type { IconRefusal, NameRefusal } from "../../shared/launcher.js";
import type { AttentionReason, LauncherOperation, LauncherView, UnavailableReason } from "./protocol.js";

// Story v2.2/005: every word of the launcher object and its interfaces, in one place (the approved Sandbox is the reference).

export const MAKE_TITLE = "Make a launcher";
export const INFO_TITLE = "Launcher";
export const WHY_TITLE = "Launcher unavailable";

export const isMac = (place: string): boolean => place.endsWith("/Applications");
export const folderWords = (place: string): string => (isMac(place) ? "your own Applications folder" : "your own application menu folder");
export const leadStart = (place: string): string => `Makes ${isMac(place) ? "an application" : "an entry"} on this computer that opens `;
export const LEAD_STRONG = "this project's";
export const LEAD_END = " Studio when you double-click it. It changes nothing in your project.";

/** The words of the plate: the state in words, which is also the start of the button's accessible name. */
export function plateWords(view: LauncherView): string {
  switch (view.state) {
    case "unavailable":
      return "Launcher unavailable";
    case "none":
      return "Make a launcher";
    case "attention":
      return `Needs attention: ${view.reason ?? ""}`;
    case "working":
      return "Working";
    case "present":
      return view.name ?? "";
  }
}

const UNAVAILABLE_SHORT: Readonly<Record<UnavailableReason, string>> = { platform: "this computer is not supported", session: "there is no graphical session", tool: "a needed tool is missing" };

export function accessibleName(view: LauncherView): string {
  switch (view.state) {
    case "none":
      return "Make a launcher. Project launcher: none yet. Opens the creation interface.";
    case "present":
      return `${view.name ?? ""}. Project launcher: present. Opens launcher management.`;
    case "attention":
      return `${plateWords(view)}. Project launcher. Opens launcher management.`;
    case "working":
      return "Working. Project launcher: an operation is under way.";
    case "unavailable":
      return `Launcher unavailable. Project launcher: unavailable, ${UNAVAILABLE_SHORT[view.reason as UnavailableReason] ?? "the reason is unknown"}. Opens the reason.`;
  }
}

export const UNAVAILABLE: Readonly<Record<UnavailableReason, { readonly says: string; readonly next: string }>> = {
  platform: { says: "Launchers are made on macOS (Apple silicon) and on Linux (Debian and Ubuntu, x64 and arm64). This computer is neither.", next: "Studio itself works as usual: start it with rdd studio." },
  session: { says: "No graphical session was found, so a launcher has nowhere to appear.", next: "Start Studio from your desktop session to make one." },
  tool: { says: "A tool or a file the launcher needs is missing.", next: "Nothing was written. Install or restore it, then try again." },
};

export const ATTENTION: Readonly<Record<AttentionReason, string>> = {
  missing: "The launcher is no longer where Studio made it: it was deleted or moved. Studio does not search for it.",
  altered: "The launcher was changed after Studio made it, so Studio will not rename, replace or remove it.",
  outdated: "What the launcher points to has changed (the Toolkit or Node.js moved, or its format is older than this Toolkit).",
  unfinished: "A creation was interrupted before it finished. Nothing usable was made.",
  unreadable: "Studio could not read the launcher or its record.",
};

export const NAME_REFUSAL: Readonly<Record<NameRefusal, string>> = {
  empty: "Enter a name.",
  "too-long": "Use 60 characters or fewer.",
  control: "A name can't contain a control character, a line break or a text-direction control.",
};

/** Why nothing was made, by the server's reason. */
export function refusalWords(reason: string | undefined, place: string): string {
  switch (reason) {
    case "name-empty":
      return NAME_REFUSAL.empty;
    case "name-too-long":
      return NAME_REFUSAL["too-long"];
    case "name-control":
      return NAME_REFUSAL.control;
    case "icon":
      return "That icon can't be used.";
    case "exists":
      return `There is already an item with that name in ${place}. Choose another name.`;
    case "already":
      return "This project already has a launcher.";
    case "parent-absent":
      return `The folder that should hold ${place} does not exist, so no launcher was made. Nothing was written.`;
    case "link":
      return `${place} is a link, so no launcher was made. Nothing was written.`;
    case "not-writable":
      return `${place} can't be written to, so no launcher was made. Nothing was written.`;
    case "platform":
    case "session":
    case "tool":
      return UNAVAILABLE[reason].says;
    case "busy":
      return "Studio is busy with the launcher. Try again.";
    default:
      return "No launcher was made.";
  }
}

export const FAILED = "The launcher could not be made. Nothing Studio made was left behind.";
export const made = (name: string, place: string, madeFolder: boolean): string => `${madeFolder ? `Made ${place}, which did not exist, and “${name}” in it.` : `Made “${name}” in ${place}.`} Studio checked that it is in place.`;

export const ENVIRONMENT_NOTE = "Terminals in a Studio this launcher starts do not see variables you export only in interactive shell startup files. The same programs and agent logins as in your terminal are found.";
export const PRESENT = "Present: the launcher is in place and intact.";
export const RUNS_NOTE = "A Studio this launcher starts keeps running, with or without an open page, until you stop it with Stop Studio or your session ends.";

export const CHOOSE_PNG = "Choose a PNG…";
export const PNG_HINT = "A square PNG, 256 to 4,096 pixels a side, at most 5 MiB. It stays on this computer.";
export const YOUR_IMAGE = "Your image";
export const PICTURE_UNREADABLE = "That PNG could not be read.";
export const ICON_REFUSAL: Readonly<Record<IconRefusal, string>> = {
  "not-png": "That file is not a PNG. Choose a PNG image.",
  incomplete: "That PNG is incomplete. Choose a complete PNG image.",
  animated: "That PNG is animated. Choose a still image.",
  "too-many-bytes": "That image is larger than 5 MiB. Choose a smaller file.",
  "not-square": "That image is not square. Choose a square image.",
  "too-small": "That image is smaller than 256 pixels. Choose a larger image.",
  "too-large": "That image is larger than 4,096 pixels. Choose a smaller image.",
};
export const pictureInfo = (name: string, side: number, bytes: number): string => `${name} · ${String(side)} × ${String(side)} · ${bytes >= 1_048_576 ? `${(bytes / 1_048_576).toFixed(1)} MiB` : `${String(Math.max(1, Math.round(bytes / 1024)))} KiB`}`;

export const NEXT: Readonly<Record<AttentionReason, string>> = {
  missing: "Create it again, or forget it.",
  altered: "Create a new one, or forget this one. The changed item stays where it is.",
  outdated: "Repair rewrites it with the same name and icon.",
  unfinished: "Create it again, or forget the leftover.",
  unreadable: "Create it again, or forget the record.",
};

export const CHANGE_ICON = "Change icon";
export const RENAME = "Rename";
export const revealLabel = (place: string): string => (isMac(place) ? "Reveal in Finder" : "Show in file manager");
export const REPAIR = "Repair";
export const CREATE_AGAIN = "Create again…";
export const FORGET = "Forget";
export const REMOVE = "Remove…";
export const REMOVE_CONFIRM = "Remove launcher";
export const CANCEL = "Cancel";
export const NEW_NAME = "New name";
export const RENAME_HINT = "The name the system shows changes; the launcher itself, and what it opens, stay the same.";
export const ICON_CHANGE_HINT = "The system may take a moment to show the new icon where it keeps a copy.";
export const removeQuestion = (name: string): string => `Remove “${name}”?`;
export const removeWords = (place: string): string => `This deletes only what Studio made: the launcher in ${place}, its icon, and its record on this computer. It does not touch your project, the Toolkit, a Studio that is running, or anything else.`;
export const REMOVE_MISSING = "The launcher is already gone: removing only clears the record.";
export const REMOVE_ALTERED = "The launcher was changed after Studio made it, so Studio leaves it where it is. Only its record and icon copy are deleted.";

/** What a change that was made says. */
export function doneWords(operation: LauncherOperation, facts: { readonly name: string; readonly place: string; readonly detail?: "removed" | "left" | "missing" | undefined }): string {
  switch (operation) {
    case "rename":
      return `Renamed to “${facts.name}”. The system may take a moment to show the new name.`;
    case "change-icon":
      return "Changed the icon. The system may take a moment to show it where it keeps a copy.";
    case "reveal":
      return isMac(facts.place) ? "Showing it in Finder." : "Showing it in the file manager.";
    case "repair":
      return "Repaired: rewritten with the same name and icon.";
    case "forget":
      return "Forgotten: the record is cleared. Nothing else was touched.";
    case "remove":
      return facts.detail === "removed" ? "Removed the launcher, its icon and its record. Your project was not touched." : facts.detail === "missing" ? "The launcher was already gone: its record and icon copy are removed." : "The launcher was changed after Studio made it, so it was left where it is. Its record and icon copy are removed.";
    case "create":
    case "create-again":
      return "";
  }
}

export function changeRefusal(reason: string | undefined, place: string): string {
  if (reason === "not-present") return "The launcher is not as it was any more. Look at its state.";
  if (reason === "missing") return "The launcher is not at its recorded place.";
  return refusalWords(reason, place);
}

export const CHANGE_FAILED = "That could not be done. The launcher is as it was.";

