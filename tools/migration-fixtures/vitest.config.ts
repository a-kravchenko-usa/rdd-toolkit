import { defineConfig } from "vitest/config";
import { testLoad } from "../../tests/support/test-load.mjs";

// The worker limit of every test run (TEST_METHODOLOGY.md, "Computer load"); see tests/support/test-load.mjs.
export default defineConfig({ test: testLoad("tools/migration-fixtures") });
