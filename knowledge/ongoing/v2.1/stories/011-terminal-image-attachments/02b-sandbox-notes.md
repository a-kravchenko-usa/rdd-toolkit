# 011-terminal-image-attachments — Sandbox notes

Sandbox stage of the approved plan ([02-plan.md](./02-plan.md), section 10). **Approved by the Product Owner on 2026-12-19, with one explicitly accepted limitation (section "The accepted limitation" below).** Part A is the interaction case; Part B is the real-agent receipt probe (SC-006).

## Case

- **Case:** `apps/sandbox/src/experiments/v2.1/011-terminal-image-attachments/` (`index.tsx`, `attach.ts`, `case.css`). Mock only: nothing is stored or sent, and a dropped file is read only for its first 12 bytes and its size.
- **Route:** `#/v2.1/011-terminal-image-attachments`; with the Sandbox's development server on its default address: http://127.0.0.1:5173/#/v2.1/011-terminal-image-attachments (started with `npm run dev -w @rdd-toolkit/sandbox`, loopback only). Open it in Safari or Chrome, not in the app's browser pane, to drag real files.
- **Real in it:** the header rules and colors of a terminal cloud (the production ones), the rules of `attach.ts` (format from the first bytes; 10 MiB per image; 20 images and 100 MiB per terminal; 200 MiB per Studio; one sentence per cause), real drag events. **Mock:** the terminal screen, the agent (it draws its own `[Image #N]` placeholder), the storage and the paste (drawn as the bytes Studio will write).
- **What it still shows:** Terminal 1 (an agent started by a command: takes drops), Terminal 2 (a shell) and Terminal 3 (an ended agent): no drop, no cue; the theme; window widths 320 to 720; Terminal 1 wrapped; *the program accepts pasted input* off; *the agent is showing a dialog*; *Next drop fails with* each cause. **The panels (the window-size count, the bytes Studio wrote, the page-guard count), the counters and the simulation controls are Sandbox furniture only and are not part of the production UI** (Product Owner, 2026-12-19).

## Product Owner decisions (2026-12-19)

All seven recommendations approved:

1. **Drag cue A, the ring** (a 3 px ring over the screen, with a small label "Drop to attach" at the top).
2. **Failure notice C, the top bar** (a bar over the top rows, so that the prompt line is never hidden).
3. **The proposed wording**, each sentence of `attach.ts` `WORDS` and the grouped form `Not attached: 2 of 3 files. 1 is not PNG, JPEG, GIF or WebP; 1 is larger than 10 MiB.`
4. **No drops on wrapped clouds**, and no cue there.
5. **The notice goes** at the next key typed in the terminal, at its close control or at the next drop, with no timer.
6. **The refusing cursor** over places that take no drop (the drag effect "none" set by the page guard).
7. **The documented dialog limitation**, in this wording: *A drop made while the agent is showing a dialog or another screen that is not its prompt, such as a permission request, a menu or a start-up notice, may not create an attachment. Studio does not detect this; drop the image again at the prompt.*

**Rejected variants, removed from the case in the same change** (one line each): *cue B*, a tinted screen with a centered label; *cue C*, a bar along the top edge; *notice A*, a bar over the bottom rows (it hid the prompt line); *notice B*, a corner card. Their code was never committed and is gone.

## What the agent checked in Part A (2026-12-19), not an approval

Typecheck and lint of the Sandbox workspace pass (re-run after the variants were removed). In the app's browser pane (Chromium) with synthetic drag events: the cue shows for a file drag over Terminal 1 in light and dark; two valid PNGs give two placeholders and two paste lines with no Enter and no notice text; a mixed drop gives one grouped notice; a drop on the shell, the ended terminal and the background is not taken and shows no cue; a text drag is not intercepted; the wrapped cloud takes no drop; the dialog case gives no placeholder and no notice; the window box stayed the same size through cues, drops and notices (the counter was first found to swallow its first real change, fixed, and then counted 1 when the width was changed on purpose and 0 after Reset). **Not checked by the agent:** a real operating-system drag into this case, Safari and WebKit, and the screen-reader announcement. (The Product Owner verified real thumbnail and Finder drags on a probe page, B-3 of the research.)

## Part B: the real-agent receipt checks (SC-006; D-6, C-3)

**What was run, and who ran it.** On 2026-12-19, after the Product Owner's authorization ("perform the remaining real-agent image receipt checks using disposable Claude Code and Codex sessions on my accounts"), the agent ran the approved probe against the real **Claude Code 2.1.353** and the real **OpenAI Codex 0.178.0** on macOS 27.2.1, in pseudo-terminals, and typed the question and pressed Enter itself (the probe never does). Image **A**: an orange background, a large dark-blue circle (3,424 bytes). Image **B**: a light-green background, a large magenta triangle, point up (3,030 bytes). Both PNG, 400 by 400 pixels, made by the probe.

**Conditions that differ from Studio's.** Studio passes the agents no permission argument. To keep the disposable sessions harmless, Claude Code was started with `--permission-mode plan` (in the repository, where it is already trusted), and Codex with `-s read-only` and a per-run override that trusts a temporary folder (`-c projects."<folder>".trust_level="trusted"`, not saved: `~/.codex/config.toml` was the same 14 lines before and after). Codex's update notice was skipped with Esc, for that run only. None of this touches the paste mechanism, but it is not Studio's default start. The probe options `--agent-arg`, `--gap` and `--big` were added during these checks; the script below is the final one.

### Results

| # | Agent | Images | Pause between pastes | Result |
|---|---|---|---|---|
| 1 | Claude Code | A | none | **Pass.** The prompt showed `[Image #1]`; the answer: solid bright orange, a large dark navy-blue circle. |
| 2 | Codex | A | none | **Pass.** `[Image #1]`; "A dark blue circle is centered on a bright orange background." |
| 3 | Claude Code | A then B | none | **Both images reached the model and were described correctly, but in the reverse order:** "Image 1" was light green with a magenta triangle, "Image 2" orange with a dark-blue circle. |
| 4 | Claude Code | A then B | none | Repeat of 3: **the same reversal.** |
| 5 | Claude Code | A then B | 250 ms | Described in the pasted order (orange first, green second). |
| 6 | Claude Code | A then B | 1000 ms | Described in the pasted order. |
| 7 | Codex | A then B | none | **Pass, in the pasted order:** 1. orange with a dark blue circle; 2. light green with a bright magenta triangle. One run. |
| 8 | Claude Code | A then B, then Backspace on the last placeholder | none | The prompt showed `[Image #1]` only; **the model received the light-green image**, the one pasted second, not the orange one the oracle expected. |
| 9 | Claude Code | A then B, then Backspace on the last placeholder | 250 ms | The prompt showed `[Image #1]` only; the model received and described the orange image, as expected. |
| 10 | Claude Code | a large A (about 1200 by 1200 pixels with random pixels) then B | 250 ms | **Interrupted at the Product Owner's instruction before any result was recorded.** Whether the question was sent is not known. |

In all runs the probe wrote only `ESC[200~` + a path + `ESC[201~` for each image, and no Enter; the temporary folder was removed each time. A Codex two-image run made before #7 also sent its prompt, but its answer was lost to a command error in this session's own shell pipeline; its result is not recorded and #7 is the Codex two-image result.

### The accepted limitation (Product Owner, 2026-12-19)

**What was observed (Claude Code 2.1.353).** When two image paths are pasted one right after the other in the same moment, the image blocks that Claude Code stores in its session transcript (read from the disposable sessions' own files) are in the order **B, A** (3,030 bytes, then 3,424), while the prompt text reads `[Image #1] [Image #2]`, with A pasted first. The model's "Image 1" was therefore not the first image pasted, and deleting the last placeholder left the image pasted **second**. This is **consistent with** the images being attached in the order in which their files finished loading, the smaller one first; **that cause is not proven**. With a 250 ms or a 1000 ms pause between the two pastes the order was correct in the runs made (#5, #6, #9), with two small files. **The pause is recorded as an observation only. Nothing here claims that any pause guarantees the order**, and a larger image was not tested (#10 was interrupted). Codex kept the order in its one run with no pause. All images did reach the model in every run.

**What is accepted.** The Product Owner accepted this as a limitation of the initial implementation. Studio pastes the images of one drop back to back, as the plan says, and **no mitigation is implemented in this Story** (no pause, no reordering). The limitation is to be stated in the Fundamental Knowledge and in the public Documentation (spec AC-014), and **no claim of order is made** for several images dropped at once, whatever the agent.

### What was not verified (unfinished, stated honestly)

- **Check #10** (a large first image with a 250 ms pause) was not completed; whether a pause helps with large images is **unknown**.
- Codex with a pause, and Codex with a deleted placeholder, were not tried (the plan's step 6 concerned Claude Code only). Codex's order was observed in **one** run, not a proof.
- The order and removal results are for the two **small** images only (about 3 KB each), and for the versions named.
- The same check **through Studio's own page**, with Studio's own default agent start (no `--permission-mode plan`, no `-s read-only`), is still to be done after implementation (SC-006's second part).
- Part A in Safari, in WebKit, with VoiceOver, and a real operating-system drag into this very case were not tested here.

### Side effects of the checks

The disposable sessions are ordinary new sessions of each agent: **8 new Claude Code sessions** in the repository's project history (the last one possibly without a question sent) and **3 new Codex sessions** (they carry the 3 KB test images in their transcripts). No existing session or personal setting was touched: every session file that existed before is still present, and Codex's configuration file is unchanged. No process of the probes is still running; the probe's temporary folder was removed after every run. The sessions were not deleted. Model requests made: up to 8 to Claude Code and 3 to Codex, each a few tokens.

### The probe's code (final)

```js
// Story v2.1/011, Sandbox Part B: the real-agent receipt probe. A THROWAWAY script, not part of any workspace and not committed as code.
// It does what Studio will do, and nothing more: it stores images in a private temporary folder laid out like Studio's (plan section 3.1) and writes, into a real agent's session, one
// bracketed paste per image holding the image's path alone: ESC[200~ path ESC[201~. It never writes an Enter or any other key. YOU type the question and press Enter yourself.
//
//   node receipt-probe.mjs <claude|codex> <1|2> [--cwd <folder>] [--agent-arg <argument>]... [--check]
//
//   1 or 2   how many images: 1 = image A; 2 = image A, then image B, written one right after the other in the same moment
//   --cwd    the folder the agent starts in (default: the current folder); use one where the agent is already trusted
//   --gap <ms>  pause between the pastes of the two images (default 0: one right after the other)
//   --big       make image A about 1200 x 1200 pixels with a band of random pixels, so that it takes longer to load than image B (a test of the pause between pastes)
//   --agent-arg  one argument passed to the agent when it starts (repeatable); the probe adds none of its own
//   --check  no human: start the agent, write the pastes, print what its prompt shows, leave WITHOUT submitting anything (no model request)
//
// Run it from the repository root (it takes node-pty from the repository's node_modules). With no --check, press Ctrl+] when the agent's prompt is showing: that key (and only that key) is
// kept by the probe and triggers the pastes; every other key goes to the agent. Leave the agent as usual (/exit, or Ctrl+C twice); the temporary folder is then removed.
import { createRequire } from "node:module";
import { deflateSync } from "node:zlib";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [, , agent, countText, ...rest] = process.argv;
const flag = (name) => rest.includes(name);
const option = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const gap = Number(option("--gap") ?? "0");
const agentArgs = rest.flatMap((value, i) => (value === "--agent-arg" ? [rest[i + 1] ?? ""] : []));
if (!["claude", "codex"].includes(agent ?? "") || !["1", "2"].includes(countText ?? "")) {
  console.error("usage: node receipt-probe.mjs <claude|codex> <1|2> [--cwd <folder>] [--agent-arg <argument>]... [--check]");
  process.exit(2);
}
const check = flag("--check");
const cwd = path.resolve(option("--cwd") ?? process.cwd());
const require = createRequire(path.join(process.cwd(), "package.json"));
const pty = require("node-pty");
const { Terminal } = require("@xterm/headless");

// ---- the two images: drawn pixel by pixel, no library -------------------------------------------------------------------------------------------------------------------------------------
function png(size, paint) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) raw.set(paint(x, y), y * (size * 3 + 1) + 1 + x * 3);
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const head = Buffer.alloc(4); head.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const tail = Buffer.alloc(4); tail.writeUInt32BE(crc(body)); return Buffer.concat([head, body, tail]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const S = 400;
const SA = flag("--big") ? 1200 : S;
const imageA = png(SA, (x, y) => (flag("--big") && y > SA - 240 ? [Math.random() * 256, Math.random() * 256, Math.random() * 256] : Math.hypot(x - SA / 2, y - SA / 2) < (SA * 140) / S ? [0, 0, 128] : [255, 140, 0]));                        // an orange background, a dark-blue circle
const imageB = png(S, (x, y) => (y > 70 && y < 340 && Math.abs(x - S / 2) < (y - 70) * 0.5 ? [255, 0, 255] : [144, 238, 144])); // a light-green background, a magenta triangle, point up

// ---- the private temporary folder, laid out like Studio's tree (plan section 3.1) ---------------------------------------------------------------------------------------------------------
const root = path.join(fs.realpathSync(os.tmpdir()), `rdd-probe-011-${String(process.getuid?.() ?? 0)}`);
const sessionDir = path.join(root, `i-${crypto.randomBytes(8).toString("hex")}`, crypto.randomBytes(16).toString("hex"));
fs.mkdirSync(sessionDir, { recursive: true, mode: 0o700 });
fs.chmodSync(root, 0o700);
const store = (bytes) => { const file = path.join(sessionDir, `${crypto.randomBytes(12).toString("hex")}.png`); fs.writeFileSync(file, bytes, { flag: "wx", mode: 0o600 }); return file; };
const files = [store(imageA), ...(countText === "2" ? [store(imageB)] : [])];
for (const file of files) if (!/^\/[A-Za-z0-9._/-]+$/.test(file)) { console.error(`the path is not a plain path: ${file}`); process.exit(1); }
const cleanup = () => fs.rmSync(root, { recursive: true, force: true });

// ---- the agent --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
const cols = process.stdout.columns || 120;
const rows = process.stdout.rows || 40;
const agentProcess = pty.spawn(agent, agentArgs, { name: "xterm-256color", cols, rows, cwd, env: process.env });
const written = [];
const pasteAll = () => { files.forEach((file, i) => { const bytes = `\x1b[200~${file}\x1b[201~`; setTimeout(() => { written.push(bytes); agentProcess.write(bytes); }, i * gap); }); };   // back to back unless --gap says otherwise

if (check) {
  const screen = new Terminal({ cols, rows, allowProposedApi: true });
  agentProcess.onData((d) => screen.write(d));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(7000);
  if (agent === "codex") { agentProcess.write("\x1b"); await sleep(3500); }   // its update notice, when there is one
  pasteAll();
  await sleep(3000);
  const buffer = screen.buffer.active; const lines = [];
  for (let i = 0; i < buffer.length; i++) { const l = buffer.getLine(i)?.translateToString(true); if (l && l.trim()) lines.push(l); }
  console.log(lines.slice(-8).join("\n"));
  const text = lines.join("\n");
  const placeholders = (text.match(/\[Image #\d+\]/g) ?? []).length;
  console.log(`\nplaceholders shown: ${String(placeholders)} (expected ${countText}); bytes written: ${written.map((w) => JSON.stringify(w.replace(/\/[^\x1b]+/, "<path>"))).join(" ")}; Enter written: no`);
  agentProcess.write("\x03"); await sleep(500); agentProcess.write("\x03"); await sleep(800); agentProcess.kill();
  cleanup();
  process.exit(placeholders === Number(countText) ? 0 : 1);
}

if (!process.stdin.isTTY) { console.error("run it in a terminal (or use --check)"); cleanup(); process.exit(2); }
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.on("data", (data) => {
  if (data.length === 1 && data[0] === 0x1d) pasteAll();   // Ctrl+]
  else agentProcess.write(data);
});
agentProcess.onData((d) => process.stdout.write(d));
process.stdout.on("resize", () => agentProcess.resize(process.stdout.columns, process.stdout.rows));
agentProcess.onExit(() => {
  process.stdin.setRawMode(false);
  cleanup();
  console.log(`\nThe probe wrote ${String(written.length)} paste(s), each ESC[200~ + a path + ESC[201~, and nothing else. The temporary folder is removed.`);
  process.exit(0);
});
process.on("SIGTERM", () => { cleanup(); process.exit(0); });
```

## Impact on requirements, plan and scenarios

Recorded by the Product Owner's explicit instruction at the close of the Sandbox:

- **Spec `AC-025`** now records what the Sandbox verified and the accepted limitation; **`AC-014`** now also requires the documentation of the ordering limitation; **D-9** and the edge case "Several images dropped at once" record the acceptance. No `FR-*` and no `SC-*` identifier changed. `FR-003` still pastes the images in the order the browser lists them; what the agent does with them is the agent's (BR-3).
- **Plan, `SC-006`:** its expected result is relaxed to the recorded outcome (the ordering and placeholder-removal checks for several images are the accepted limitation for Claude Code), and risk **R-13** was added. No design change.
- **Product obligations (PM-1):** the Documentation pages named in the plan also state the ordering limitation. No availability term changes.
