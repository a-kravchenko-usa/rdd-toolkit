// Prints an increasing number every 100 ms.
import process from "node:process";
import { setInterval } from "node:timers";
let n = 0;
process.stdout.write("COUNTER-READY\r\n");
setInterval(() => process.stdout.write(`COUNT ${++n}\r\n`), 100);
