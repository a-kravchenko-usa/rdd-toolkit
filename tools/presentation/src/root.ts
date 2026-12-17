import path from "node:path";
import { fileURLToPath } from "node:url";

/** The repository this tool is built in: `tools/presentation/dist/` is three levels below it. */
export const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
