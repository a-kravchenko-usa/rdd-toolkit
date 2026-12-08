import path from "node:path";
import { fileURLToPath } from "node:url";

/** Where the fixtures and the stored historical projects are. This module names no methodology file. */
const here = path.dirname(fileURLToPath(import.meta.url));
const toolRoot = path.dirname(here);

export const FIXTURES = path.join(toolRoot, "fixtures");
export const HISTORICAL = path.join(path.dirname(path.dirname(toolRoot)), "tests", "fixtures", "historical");
export const REPOSITORY = path.dirname(path.dirname(toolRoot));
