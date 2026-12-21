// Story v2.2/005: the launch entry for tests. It runs the built modules of the launch with places of the test's own, and records what would be opened and shown instead of opening a
// browser or a dialog. No code of the package can do this: the shipped entry replaces nothing.
import { appendFileSync, readFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { run } from "../../../dist/launch/main.js";

const config = JSON.parse(readFileSync(process.env.RDD_LAUNCH_TEST, "utf8"));
const launcher = { locations: { records: config.records, log: config.log }, temporary: config.temporary };
process.exitCode = await run(process.argv.slice(2), {
  entry: fileURLToPath(import.meta.url),
  records: config.records,
  temporary: config.temporary,
  open: async (address) => {
    appendFileSync(config.opened, `${address}\n`);
    return true;
  },
  show: async (text) => appendFileSync(config.shown, `${text}\n`),
  hooks: { launcher, records: { disabled: true }, ...(config.commands === true ? {} : { commands: { disabled: true } }) },
});
