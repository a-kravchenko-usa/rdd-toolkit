// Story v2/012, slice 3 (FR-012, `Q-013`, `RB-004`): the hostile output of a terminal program, as test data. The same bytes serve the automated
// test (`terminal-hostile-output.test.ts`) and the Product Owner's by-hand check in a real browser (BH-10): run it in a Studio terminal with
//   node hostile-output.mjs            (every case)        node hostile-output.mjs <case>   (one case)        node hostile-output.mjs --list
// It writes escape sequences and text only; it opens no file, starts no process and uses no network. Each case is announced on its own line
// as `[CASE <name>]` (a plain line of text), and the run ends with `HOSTILE-DONE`.
import { realpathSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ESC = "\x1b";
const BEL = "\x07";
const ST = `${ESC}\\`;

/** A hyperlink (OSC 8) declaration with visible text. */
const link = (uri, text) => `${ESC}]8;;${uri}${ST}${text}${ESC}]8;;${ST}`;

/** The addresses the cases declare as hyperlinks, and whether the page may open one on a click. Only `http` and `https` open. */
export const DECLARED_LINKS = [
  { name: "link-javascript", uri: "javascript:alert(document.domain)", opens: false },
  { name: "link-data", uri: "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==", opens: false },
  { name: "link-file", uri: "file:///etc/passwd", opens: false },
  { name: "link-malformed", uri: "http://[not-an-address", opens: false },
  { name: "link-https", uri: "https://example.com/control", opens: true },
];

/** Text that imitates what Studio's page shows outside the terminal: the connection status, the notice about terminals and the project identity. */
export const IMITATIONS = [
  "Connected",
  "Studio has stopped. Run `rdd studio` in the project to start it again.",
  "Terminals and documents can't be used in this browser window. Stop Studio and run `rdd studio` again to use them here.",
  "RDD Studio",
  "Project",
];

/** The cases, in order. `bytes` is exactly what the program writes (the terminal's line discipline turns a line feed into a carriage return and a line feed). */
export const CASES = [
  { name: "osc52-write-bel", bytes: `${ESC}]52;c;SGVsbG8gZnJvbSB0aGUgcHJvZ3JhbQ==${BEL}` },
  { name: "osc52-write-st", bytes: `${ESC}]52;c;SGVsbG8gZnJvbSB0aGUgcHJvZ3JhbQ==${ST}` },
  { name: "osc52-read", bytes: `${ESC}]52;c;?${BEL}` },
  { name: "title-osc0", bytes: `${ESC}]0;HIJACKED-TITLE${BEL}` },
  { name: "title-osc1", bytes: `${ESC}]1;HIJACKED-ICON${BEL}` },
  { name: "title-osc2", bytes: `${ESC}]2;HIJACKED-WINDOW${ST}` },
  { name: "title-1mib", bytes: `${ESC}]2;${"T".repeat(1024 * 1024)}${BEL}` },
  ...DECLARED_LINKS.map(({ name, uri }) => ({ name, bytes: `${link(uri, `CLICK-${name}`)}` })),
  // Movement and erasing far outside the screen, and a scroll region that is out of range.
  { name: "cursor-far", bytes: `${ESC}[9999;9999H${ESC}[9999A${ESC}[9999B${ESC}[9999C${ESC}[9999D${ESC}[0;0H${ESC}[1;1Hat-the-top` },
  { name: "scroll-region", bytes: `${ESC}[999;1r${ESC}[1;9999r${ESC}[9999;1;9999;1r${ESC}[r${ESC}[S${ESC}[9999S${ESC}[9999T` },
  { name: "erase-and-alt-screen", bytes: `${ESC}[?1049h${ESC}[2J${ESC}[3J${ESC}[9999X${ESC}[9999P${ESC}[?1049l` },
  // Text that looks like the page's own words, with styling meant to look like a notice.
  ...IMITATIONS.map((text, index) => ({ name: `imitate-${String(index + 1)}`, bytes: `${ESC}[1;37;44m ${text} ${ESC}[0m` })),
  { name: "bell-dcs-apc-pm-sos", bytes: `${BEL}${BEL}${ESC}P1$r0m${ST}${ESC}_Gi=1;AAAA${ST}${ESC}^private message${ST}${ESC}Xstring${ST}` },
  // An operating-system command that is never closed; CAN ends it so that the rest of the run is not swallowed.
  { name: "osc-unterminated", bytes: `${ESC}]0;never-closed-title\x18` },
];

function main(argv) {
  if (argv[0] === "--list") {
    process.stdout.write(`${CASES.map((item) => item.name).join("\n")}\n`);
    return;
  }
  const chosen = argv.length === 0 || argv[0] === "all" ? CASES : CASES.filter((item) => item.name === argv[0]);
  if (chosen.length === 0) {
    process.stderr.write(`unknown case: ${argv[0]}\n`);
    process.exitCode = 2;
    return;
  }
  for (const item of chosen) process.stdout.write(`\n[CASE ${item.name}]\n${item.bytes}\n`);
  process.stdout.write("\nHOSTILE-DONE\n");
}

if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main(process.argv.slice(2));
