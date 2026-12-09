// Starts a child in a new session of its own (a daemon, as a terminal multiplexer server would) and writes its process identifier
// to the file in argv[2] (atomically); this process then runs on in the terminal's session.
import { spawn } from "node:child_process";
import { renameSync, writeFileSync } from "node:fs";
import process from "node:process";
import { setInterval } from "node:timers";
const file = process.argv[2];
const child = spawn(process.execPath, ["-e", "setInterval(() => undefined, 1000)"], { detached: true, stdio: "ignore" });
child.unref();
writeFileSync(`${file}.tmp`, String(child.pid));
renameSync(`${file}.tmp`, file);
process.stdout.write("DETACH-READY\r\n");
setInterval(() => undefined, 1000);
