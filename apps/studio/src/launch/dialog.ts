import { execFile } from "node:child_process";
import { appendFileSync, chmodSync, existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { TITLE } from "./messages.js";

// Story v2.2/005, plan PD-12 (FR-020): how a launch, which has no terminal, tells the user what is wrong. The text is always an argument, so it is data: macOS gets a native dialog;
// Linux a notification or a dialog where one of the usual programs is installed, and otherwise a line in the user's log. Each program is named by its full path and run without a shell.

const OSASCRIPT = "/usr/bin/osascript";
const NOTIFY_SEND = "/usr/bin/notify-send";
const ZENITY = "/usr/bin/zenity";
const KDIALOG = "/usr/bin/kdialog";
/** A dialog nobody answers is given up: no process waits for ever. */
export const DIALOG_SECONDS = 600;
export const LOG_BYTES = 64 * 1024;

export interface DialogPorts {
  readonly platform: NodeJS.Platform;
  /** The log of failures where no dialog exists. */
  readonly log: string;
  /** Whether the program ran and said it succeeded. */
  run?(executable: string, args: readonly string[]): Promise<boolean>;
  exists?(executable: string): boolean;
}

const runProgram = (executable: string, args: readonly string[]): Promise<boolean> =>
  new Promise((resolve) => {
    execFile(executable, [...args], { timeout: (DIALOG_SECONDS + 10) * 1000, shell: false }, (error) => resolve(error === null));
  });

/** For the programs that read markup in their text. */
const plain = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function macDialogArguments(text: string): string[] {
  return ["-e", "on run argv", "-e", "activate", "-e", `display dialog (item 1 of argv) with title (item 2 of argv) buttons {"OK"} default button "OK" with icon caution giving up after ${String(DIALOG_SECONDS)}`, "-e", "end run", text, TITLE];
}

function writeLog(file: string, text: string): void {
  mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const line = `${new Date().toISOString()} ${text}\n`;
  let size = 0;
  try {
    size = statSync(file).size;
  } catch {
    // No log yet
  }
  if (size > LOG_BYTES) writeFileSync(file, line, { mode: 0o600 });
  else appendFileSync(file, line, { mode: 0o600 });
  chmodSync(file, 0o600);
}

export async function showFailure(text: string, ports: DialogPorts): Promise<void> {
  const run = ports.run ?? runProgram;
  const exists = ports.exists ?? existsSync;
  if (ports.platform === "darwin") {
    if (await run(OSASCRIPT, macDialogArguments(text))) return;
  } else {
    const programs: readonly (readonly [string, readonly string[]])[] = [
      [NOTIFY_SEND, [`--app-name=${TITLE}`, TITLE, plain(text)]],
      [ZENITY, ["--error", "--no-markup", `--title=${TITLE}`, `--text=${text}`]],
      [KDIALOG, ["--title", TITLE, "--error", plain(text)]],
    ];
    for (const [executable, args] of programs) if (exists(executable) && (await run(executable, args))) return;
  }
  try {
    writeLog(ports.log, text);
  } catch {
    // There is nowhere left to say it
  }
}
