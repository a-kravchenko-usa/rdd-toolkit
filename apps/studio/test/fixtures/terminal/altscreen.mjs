// Enters the alternate screen, sets modes inside the restoration contract (application cursor keys, bracketed paste, any-event
// mouse tracking), draws attributed text (24-bit color, bold, inverse) and leaves the cursor at a known position, then idles.
import process from "node:process";
import { setInterval } from "node:timers";
const out = (text) => process.stdout.write(text);
out("\x1b[?1049h\x1b[2J\x1b[H");
out("\x1b[?1h\x1b[?2004h\x1b[?1003h");
out("\x1b[1;1H\x1b[38;2;255;100;0mORANGE\x1b[0m \x1b[1mBOLD\x1b[0m \x1b[7mINVERSE\x1b[0m");
out("\x1b[3;5H\x1b[48;2;0;0;200m\x1b[38;5;220mBLUE-ON-GOLD\x1b[0m");
out("\x1b[5;10Hwide: 中文 😀");
out("\x1b[7;20H");
process.stdout.write("");
setInterval(() => undefined, 1000);
