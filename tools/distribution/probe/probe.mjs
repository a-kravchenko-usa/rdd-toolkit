// The npm refusal probe (plan §4.11). It calls the toolchain npm's own `libnpmpublish` publish() as a LIBRARY
// function, with the exact tarball's manifest and bytes, an unroutable registry and no credentials. It runs only
// inside the layers of deny-network.mjs, Node's permission model and an OS-level network block. No publish
// command, dry run or real, is ever invoked.
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";

const [npmDirectory, tarballPath, manifestText] = process.argv.slice(2);
const outcome = { threw: false, code: null, message: null, loaded: false };
try {
  const require = createRequire(path.join(npmDirectory, "node_modules", "probe-anchor.js"));
  const { publish } = require("libnpmpublish");
  outcome.loaded = true;
  const manifest = JSON.parse(manifestText);
  await publish(manifest, readFileSync(tarballPath), { registry: "http://192.0.2.1/" });
} catch (error) {
  outcome.threw = true;
  outcome.code = typeof error?.code === "string" ? error.code : null;
  outcome.message = typeof error?.message === "string" ? error.message.split("\n")[0] : null;
}
process.stdout.write(`${JSON.stringify(outcome)}${Buffer.alloc(0).toString()}\n`);
