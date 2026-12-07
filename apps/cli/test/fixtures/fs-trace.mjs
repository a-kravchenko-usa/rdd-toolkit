// Test-only preload (node --import). It records every filesystem path the process names, one
// JSON line per call, in the file named by RDD_FS_TRACE, so tests can show what `rdd` touched.
// It wraps the CommonJS `fs` and `fs/promises` objects and syncs the ESM named exports.
import { Buffer } from "node:buffer";
import { createRequire, syncBuiltinESMExports } from "node:module";
import process from "node:process";
import { URL } from "node:url";

const require = createRequire(import.meta.url);
const fs = require("node:fs");
const promises = require("node:fs/promises");
const target = process.env["RDD_FS_TRACE"];

if (target !== undefined) {
  const write = fs.appendFileSync.bind(fs);
  const record = (operation, ...paths) => {
    for (const p of paths) {
      if (typeof p !== "string" && !(p instanceof URL) && !Buffer.isBuffer(p)) continue;
      const text = p instanceof URL ? p.pathname : p.toString();
      if (text === target) continue;
      write(target, `${JSON.stringify({ operation, path: text })}\n`);
    }
  };
  // An `open` also records its flags (Story 006, AC-002: no open for writing). Other operations keep their two fields.
  const recordOpen = (operation, path, flags) => {
    if (typeof path !== "string" && !(path instanceof URL) && !Buffer.isBuffer(path)) return;
    const text = path instanceof URL ? path.pathname : path.toString();
    if (text === target) return;
    write(target, `${JSON.stringify({ operation, path: text, flags: flags === undefined ? null : flags })}\n`);
  };
  const PATH_FIRST = ["access", "appendFile", "chmod", "copyFile", "lstat", "mkdir", "open", "opendir", "readFile", "readdir", "readlink", "realpath", "rm", "rmdir", "stat", "truncate", "unlink", "utimes", "writeFile", "createReadStream", "createWriteStream", "exists"];
  const PATH_TWO = ["link", "rename", "symlink", "copyFile"];
  const wrap = (module, name, count, sync) => {
    const original = module[name];
    if (typeof original !== "function") return;
    module[name] = function traced(...args) {
      if (name === "open" || name === "openSync") recordOpen(name, args[0], args[1]);
      else record(name, ...args.slice(0, count));
      return original.apply(this, args);
    };
    void sync;
  };
  for (const name of PATH_FIRST) {
    wrap(fs, name, 1);
    wrap(fs, `${name}Sync`, 1);
    wrap(promises, name, 1);
  }
  for (const name of PATH_TWO) {
    wrap(fs, name, 2);
    wrap(fs, `${name}Sync`, 2);
    wrap(promises, name, 2);
  }
  syncBuiltinESMExports();
}
