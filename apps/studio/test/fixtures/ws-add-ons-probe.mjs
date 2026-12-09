// Test-only: loads `ws` in a fresh process, either as anyone would (`control`) or through Studio's channel module (`guarded`),
// with fake `bufferutil` and `utf-8-validate` packages reachable through NODE_PATH that record that they were loaded.
//   node ws-add-ons-probe.mjs control|guarded
import process from "node:process";
import { URL } from "node:url";

const mode = process.argv[2];
if (mode === "control") await import("ws");
else if (mode === "guarded") await import(new URL("../../dist/server/channel.js", import.meta.url).href);
else throw new Error("unknown mode");
process.stdout.write(`${JSON.stringify({ WS_NO_BUFFER_UTIL: process.env["WS_NO_BUFFER_UTIL"] ?? null, WS_NO_UTF_8_VALIDATE: process.env["WS_NO_UTF_8_VALIDATE"] ?? null })}\n`);
