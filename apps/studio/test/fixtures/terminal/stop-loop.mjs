// A foreground program for suspension tests: prints a heartbeat counter every 100 ms.
import process from "node:process";
import { setInterval } from "node:timers";
let n = 0;
setInterval(() => process.stdout.write(`LOOP ${++n}\r\n`), 100);
