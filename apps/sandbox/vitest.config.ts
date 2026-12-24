import { defineConfig, mergeConfig } from "vitest/config";
import { testLoad } from "../../tests/support/test-load.mjs";
import viteConfig from "./vite.config.js";

// The worker limit of every test run (TEST_METHODOLOGY.md, "Computer load"); see tests/support/test-load.mjs.
export default mergeConfig(viteConfig, defineConfig({ test: testLoad("apps/sandbox") }));
