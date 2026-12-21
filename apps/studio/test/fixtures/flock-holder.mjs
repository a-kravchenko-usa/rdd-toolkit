// Test-only: a separate process that opens a file, takes the exclusive lock of `src/server/flock.ts` on it, prints the result and waits to be killed.
//   node flock-holder.mjs <file>
import { openSync } from "node:fs";
import process from "node:process";
import { setInterval } from "node:timers";
import { lockDescriptor } from "../../dist/server/flock.js";

const descriptor = openSync(process.argv[2], "a+");
process.stdout.write(`${lockDescriptor(descriptor, "exclusive")}\n`);
setInterval(() => undefined, 1000);
