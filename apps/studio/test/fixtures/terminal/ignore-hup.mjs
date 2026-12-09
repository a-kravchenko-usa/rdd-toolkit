// Ignores the hang-up and records it in the state file (argv[2]), then runs until it is killed.
import { appendFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { setInterval } from "node:timers";
const file = process.argv[2];
writeFileSync(file, `READY ${process.pid}\n`);
process.on("SIGHUP", () => appendFileSync(file, "HUP\n"));
process.stdout.write("IGNORE-HUP-READY\r\n");
setInterval(() => undefined, 1000);
