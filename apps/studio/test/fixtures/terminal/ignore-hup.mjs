// Ignores the hang-up and records it in the state file (argv[2]), then runs until it is killed. Since it ignores the hang-up, a test process that dies without ending its
// sessions would leave it running for good (Issue Q-018), so it ends itself after ten minutes, far beyond any bound a test holds Studio to.
import { appendFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { setInterval, setTimeout } from "node:timers";
const file = process.argv[2];
writeFileSync(file, `READY ${process.pid}\n`);
process.on("SIGHUP", () => appendFileSync(file, "HUP\n"));
process.stdout.write("IGNORE-HUP-READY\r\n");
setInterval(() => undefined, 1000);
setTimeout(() => process.exit(0), 10 * 60_000);
