// Story v3/002, task 1.1. A Vitest setup file for every workspace whose tests can detect or start an agent.
// It puts stand-ins named after the supported agents' executables first on the search path, so that a test, or a process a test
// starts with the inherited environment, cannot reach the agent installed on the machine. A test that needs an agent already
// supplies its own fixture on its own search path.
import path from "node:path";
import { fileURLToPath } from "node:url";

export const TRIPWIRE_DIRECTORY = path.join(path.dirname(fileURLToPath(import.meta.url)), "agent-tripwire", "bin");

const entries = (process.env["PATH"] ?? "").split(path.delimiter).filter((entry) => entry !== TRIPWIRE_DIRECTORY);
process.env["PATH"] = [TRIPWIRE_DIRECTORY, ...entries].join(path.delimiter);
