// Records the exact bytes it receives (raw mode) into the file named by argv[2]; ends on a NUL byte. `--decckm` switches the
// application cursor keys mode on before it reads.
import { appendFileSync, writeFileSync } from "node:fs";
import process from "node:process";
const file = process.argv[2];
writeFileSync(file, "");
if (process.argv.includes("--decckm")) process.stdout.write("\x1b[?1h");
if (process.argv.includes("--bracketed")) process.stdout.write("\x1b[?2004h");
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdout.write("ECHO-READY\r\n");
process.stdin.on("data", (chunk) => {
  appendFileSync(file, chunk);
  if (chunk.includes(0)) process.exit(0);
});
