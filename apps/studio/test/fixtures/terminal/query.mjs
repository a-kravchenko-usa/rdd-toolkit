// Asks the terminal for the cursor position (DSR) and prints what comes back.
import process from "node:process";
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdout.write("\x1b[6n");
process.stdin.once("data", (chunk) => {
  process.stdout.write(`\r\nREPLY ${JSON.stringify(chunk.toString("latin1"))}\r\n`);
  process.exit(0);
});
