// Test-only entry point. It is NOT part of the shipped CLI: it calls the CLI's public runMain
// with commands that exist only so tests can exercise behavior the (empty) shipped CLI cannot reach.
import { RddFailure } from "@rdd-toolkit/core";
import { rmdirSync } from "node:fs";
import process from "node:process";
import { setInterval } from "node:timers";
import { runMain } from "../../dist/index.js";

const command = (name, handler) => ({ name, summary: `Fixture ${name}`, description: `Fixture command ${name}.`, handler });

const commands = [
  command("ok", (context) => {
    context.stdout.write(`cwd=${context.cwd}\n`);
  }),
  command("wait", (context) => {
    context.stdout.write("ready\n");
    setInterval(() => undefined, 1000);
    return new Promise(() => undefined);
  }),
  command("big", (context) => {
    const line = `${"x".repeat(1023)}\n`;
    for (let i = 0; i < 1100; i++) context.stdout.write(line);
  }),
  command("fail-usage", () => {
    throw new RddFailure("usage", "fixture usage failure");
  }),
  command("fail-operational", () => {
    throw new RddFailure("operational", "fixture operational failure");
  }),
  command("fail-internal", () => {
    throw new Error("fixture internal failure");
  }),
];

// Deleted-cwd mode: remove the (empty) working directory before the CLI starts.
if (process.env["RDD_FIXTURE_DELETE_CWD"] === "1") rmdirSync(process.cwd());

await runMain({ commands });
