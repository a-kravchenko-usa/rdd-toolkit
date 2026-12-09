// A stand-in "agent": prints a question and a permission request, each answered by one keystroke typed in the terminal.
// Not a real agent: it calls nothing and knows no model. Its name means nothing to Studio.
import process from "node:process";
process.stdin.setRawMode(true);
process.stdin.resume();
const keys = [];
const step = (text) => process.stdout.write(`${text}\r\n`);
step("QUESTION: Shall I continue? (y/n)");
process.stdin.on("data", (chunk) => {
  keys.push(...chunk.toString("utf8"));
  if (keys.length === 1) step("PERMISSION: May I write the file? (y/n)");
  if (keys.length >= 2) {
    step(`DONE ${keys.join("")}`);
    process.stdin.setRawMode(false);
    process.exit(0);
  }
});
