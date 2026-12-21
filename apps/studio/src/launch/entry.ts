import { fileURLToPath } from "node:url";
import { run } from "./main.js";

// Story v2.2/005, plan PD-1: the file a project's launcher runs with the installed Node.js. An internal module with its own declared root in the package; not a command of `rdd`.

process.exitCode = await run(process.argv.slice(2), { entry: fileURLToPath(import.meta.url) });
