// Prints the terminal's size at start and on every window-size change (SIGWINCH), numbered, so that a test counts the applications.
import process from "node:process";
import { setInterval } from "node:timers";
let n = 0;
const report = () => process.stdout.write(`WINCH ${process.stdout.columns} ${process.stdout.rows} ${++n}\n`);
process.stdout.on("resize", report);
report();
setInterval(() => undefined, 1000);
