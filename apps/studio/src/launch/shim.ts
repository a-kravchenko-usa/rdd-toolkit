import { TITLE, failureText } from "./messages.js";

// Story v2.2/005, plan PD-7: the program inside a macOS launcher. It is the same fixed text for every launcher but three literals (the Node.js, the launch entry and the project's key);
// no name or path the user typed is in it. The writer makes it with this function and the state reading compares the installed bytes with it. It only finds out whether Node.js and
// the Toolkit are there, says so natively when not, and becomes the launch entry.

export interface Shim {
  readonly node: string;
  readonly entry: string;
  readonly key: string;
}

/** A text as one single-quoted word of a POSIX shell. */
export const shellWord = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;

const tell = (text: string): string =>
  `/usr/bin/osascript -e 'on run argv' -e 'activate' -e 'display dialog (item 1 of argv) with title (item 2 of argv) buttons {"OK"} default button "OK" with icon caution giving up after 600' -e 'end run' ${shellWord(text)} ${shellWord(TITLE)}`;

export function renderShim({ node, entry, key }: Shim): string {
  return [
    "#!/bin/sh",
    "# An RDD Studio launcher. Studio compares these bytes before it changes or removes this launcher.",
    `node=${shellWord(node)}`,
    `entry=${shellWord(entry)}`,
    'if [ ! -x "$node" ]; then',
    `  ${tell(failureText("node-missing"))}`,
    "  exit 1",
    "fi",
    'if [ ! -f "$entry" ]; then',
    `  ${tell(failureText("toolkit-missing"))}`,
    "  exit 1",
    "fi",
    `exec "$node" "$entry" launch ${shellWord(key)}`,
    "",
  ].join("\n");
}
