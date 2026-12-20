// Test-only (Story v2.1/011): a separate process that holds an instance folder's ownership lock until it is killed or its input closes.
//   node attachment-holder.mjs <instanceDirectory>
// It prints `claimed <pid>` or `refused`.
import process from "node:process";
import { setInterval } from "node:timers";
import { claim } from "../../dist/server/attachments/ownership.js";

const ownership = claim(process.argv[2]);
if (ownership === undefined) {
  process.stdout.write("refused\n");
  process.exit(3);
}
process.stdout.write(`claimed ${process.pid}\n`);
process.stdin.resume();
process.stdin.on("end", () => process.exit(0));
setInterval(() => undefined, 1000);
