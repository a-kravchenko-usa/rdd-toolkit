# 011-terminal-image-attachments — Research notes

Raw discovery for [01-spec.md](./01-spec.md). Facts here were observed on **2026-12-19** on macOS 27.2.1 (Apple silicon), Node.js 24.22.2, **Claude Code 2.1.353** and **OpenAI Codex CLI 0.178.0**. Nothing in this file is a requirement; the specification cites it by its identifiers (**F-1** and so on). Each entry says whether it was **observed** here, **read** from a source, or is **not verified**.

## 1. How the agents were probed

A small Node script started the real agent on a real pseudo-terminal (`node-pty`, from this repository's `node_modules`), kept its screen in `@xterm/headless` (the same emulator family as Studio's server), wrote a **bracketed paste** (`ESC[200~ … ESC[201~`) or keystrokes into it, and printed the screen rows. **No prompt was ever submitted** (no Enter was sent), so no model request was made. Test images were tiny synthetic files in a temporary directory **outside** the project (a path under `/private/tmp`).

Two side effects to disclose. (a) Codex was first started in this repository's folder, which is not trusted in the user's Codex configuration: it showed an update notice, then a "Folder access" trust dialog and an "Agent Command Center" view. An Escape and some typed characters and pastes landed on those screens; **trust was never accepted** and no Enter was sent. The remaining Codex probes ran in a folder that the user's Codex configuration already trusts. (b) Claude Code was started several times in this repository's folder and exited with Ctrl-C; no session was created.

Reproduction (run from the repository root; `PROGRAM` is `claude` or `codex`, `STEPS` a JSON list such as `[{"label":"paste","paste":"/abs/path/plain.png","wait":2000}]`, `CWD` a folder the agent trusts):

```js
// probe.mjs  —  node probe.mjs PROGRAM CWD STEPS
import { createRequire } from "node:module";
const req = createRequire(process.cwd() + "/package.json");
const pty = req("node-pty");
const { Terminal } = req("@xterm/headless");
const [, , program, cwd, stepsJson] = process.argv;
const steps = JSON.parse(stepsJson);
const term = new Terminal({ cols: 120, rows: 40, allowProposedApi: true });
const p = pty.spawn(program, [], { name: "xterm-256color", cols: 120, rows: 40, cwd, env: process.env });
p.onData((d) => term.write(d));
const dump = (label) => {
  const b = term.buffer.active, lines = [];
  for (let i = 0; i < b.length; i++) { const l = b.getLine(i)?.translateToString(true); if (l && l.trim()) lines.push(l); }
  console.log("=== " + label + " ===\n" + lines.slice(-14).join("\n"));
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(7000);
for (const s of steps) {
  if (s.paste !== undefined) p.write("\x1b[200~" + s.paste + "\x1b[201~");
  if (s.type !== undefined) p.write(s.type);
  await sleep(s.wait ?? 2000);
  dump(s.label);
}
p.write("\x03"); await sleep(500); p.write("\x03"); await sleep(800); p.kill(); process.exit(0);
```

## 2. What the agents do with a pasted image path

| # | Finding | Status |
|---|---|---|
| **F-1** | **Claude Code 2.1.353:** a bracketed paste that consists **only of image paths** becomes one `[Image #N]` placeholder per path, inline at the cursor, also when text is already in the prompt and when typing continues around it. The path may be outside the project; a path with spaces works as `shot\ one.png` or in single quotes; **several paths in one paste, separated by a newline, give several placeholders**. | observed |
| **F-2** | **Claude Code:** a paste that **mixes text with the path** (`look at /…/x.png please`) is **not** converted, and a path **typed** key by key is **not** converted. A path is converted only when it is the whole content of a paste. | observed |
| **F-3** | **Claude Code:** the formats converted were `png`, `jpg`, `jpeg`, `gif` and `webp` (the `webp` probe file held PNG bytes under a `.webp` name). `bmp`, `tiff`, `heic` and `svg` were **not** converted (left as text). | observed |
| **F-4** | **Claude Code:** Backspace right after a placeholder removed the whole placeholder (observed once, for the last one). | observed |
| **F-5** | **OpenAI Codex 0.178.0:** a bracketed paste of **one** image path becomes `[Image #N]`, inline with typed text; a path with escaped spaces works. A paste of **two paths separated by a newline is not converted**: both stay as text. So the form that works for **both agents** is **one paste per path**. | observed |
| **F-6** | **Codex:** converted formats were `png`, `jpg`, `jpeg`, `gif`, `tiff` and a real `webp` (made with `cwebp`; a first PNG-bytes `.webp` probe file was not converted, which is why the real one was tried). `bmp`, `heic` and `svg` were **not** converted. | observed |
| **F-7** | **Both agents:** the common set that both convert is **PNG, JPEG, GIF and WebP**. Whether the **model accepts** the image (size, dimensions) was **not** tested: no prompt was submitted. Claude's API limits are published as 5 MB per image; this was not checked against Claude Code's own handling of larger files. | observed (conversion) / not verified (model side) |
| **F-8** | **Both agents:** `Alt+Enter` (`ESC CR`) inserted a **line break** in the prompt (observed in both); a plain Enter is the submit key (documented by both agents, not exercised here). | observed (line break) |
| **F-9** | **Dialogs take the paste.** Codex 0.178.0 opens an update notice and, for an untrusted folder, a trust dialog at start-up; a paste during them is received by the dialog, not by the composer. An agent that is not at its composer cannot attach an image. | observed |
| **F-10** | **Superseded (2026-12-19).** The question whether an Enter right after a pasted path races the agent's attaching belonged to the withdrawn design that wrote the Enter. Option B writes only the paste, so it no longer arises. What remains to verify, in the Sandbox with both real agents: that the placeholder a Studio paste produces reaches the model with the image on a normal submission by the user, including two pastes in quick succession (Codex was only probed with 1 s between pastes). | **not verified** (Sandbox, spec AC-025) |
| **F-11** | **Not verified: when the agent reads the file.** At paste time (the placeholder then carries the image) or at submission. The specification does not depend on the answer: delivered files are kept until the terminal's process is confirmed ended, even if the user removes the placeholder. | **not verified** |
| **F-12** | **Read, not observed:** the vendors document three ways to give an image: drag-and-drop of a file into the terminal (the terminal pastes its path), pasting from the clipboard (Ctrl+V on macOS for Claude Code), and a path in the prompt; Codex also has `--image` / `-i` at start and says that drag-and-drop depends on the terminal emulator. Third-party reports say a plain path in a prompt (no placeholder) is read as a file and may need a permission outside the working folder. This was **not** tested; the specification uses only the placeholder mechanism that F-1 and F-5 observed. | read (secondary sources) |

## 3. Studio facts that the specification builds on

| # | Fact | Where |
|---|---|---|
| **S-1** | A terminal started by a Studio command has the **agent itself as its process**, and the page is told its agent (`started`: agent, target, effort, resumed). A shell terminal that the user opens has no known agent: Studio "keeps no list of programs and does not examine what they print". | [product/studio.md](../../../../fundamental/product/studio.md) *Terminals*, *Commands from the world* |
| **S-2** | Studio already types into a running terminal's own input: a command sent to a **running** conversation is written as one **bracketed paste** (when the session's emulator reports bracketed-paste mode, which the server reads from its headless emulator) followed by `\r`. | `apps/studio/src/server/commands.ts` (`#typed`), `terminal/session.ts` (`bracketedPaste`) |
| **S-3** | xterm.js 6.0.0 encodes **Enter and Shift+Enter as a bare `\r`**, and **Alt+Enter as `ESC CR`**. Studio's page has one key handler on the emulator, for the focus-escape chord. | `node_modules/@xterm/xterm/src/common/input/Keyboard.ts`; `page/terminal/xterm-view.tsx` |
| **S-4** | The page's content security policy is `default-src 'none'; … img-src 'self'; …`, asserted byte-for-byte unchanged by guards. An `<img>` from a `blob:` or `data:` address is therefore refused today. The page has **no drop handling** of any kind. | `apps/studio/src/server/headers.ts`; grep of `apps/studio/src` and `packages/presentation/src` |
| **S-5** | The authenticated channel's frames are bounded (64 KiB for terminal messages; 2 MiB plus 64 KiB for an authenticated document save); there is **no HTTP route that carries content or a request body** (a body gets a 413). A multi-megabyte image cannot be a single terminal message today. | [technical/studio.md](../../../../fundamental/technical/studio.md) *channel.ts*, *server.ts* |
| **S-6** | An existing, similar case: **Story `v2.1/006`'s plan exception E-1** (approved) makes one private folder in the user's temporary directory, with a socket and key files, removed at shutdown **synchronously also on a forced stop**; after a kill it "stays until macOS clears it", with no recovery. `mkdtemp` makes the folder private to the user. | [006 plan §2](../006-agent-context-usage-indicator/02-plan.md) E-1; `apps/studio/src/server/reporting/socket.ts` |
| **S-7** | Ownership and cleanup mechanisms that exist: the resource registry (`own(name, dispose)`, reverse-order disposal within 5 s, 7 s with terminals), the list of **forced-ending listeners** run synchronously on a second signal, the terminal registry's `disposeAll`, and `forceEndSync`; a session's end is confirmed before its tab is removed, and a session whose process ended stays listed. The one-instance-per-project **kernel lock** (`.rdd/studio.lock`, released by the kernel when the process dies) shows that a process-death-safe ownership proof is already a practice here. | [technical/studio.md](../../../../fundamental/technical/studio.md) *run.ts*, *claim.ts*, *registry.ts* |
| **S-8** | `AGENTS.md` §6 *Project isolation*: "File access through Studio must remain within the project boundary." Story 006's E-1 recorded an exception for its own folder at Plan; the constitution's wording was not changed there. | `AGENTS.md`; 006 plan |

## 4. Browser support for dragging into the page

| # | Finding | Status |
|---|---|---|
| **B-1** | A file dragged from Finder, the Desktop or another file manager onto a web page reaches a `drop` handler as a `File` in `DataTransfer.files` (standard HTML drag-and-drop, supported by Safari and Chrome). The page reads the bytes with the File API. The page **never learns the file's path**. Without `preventDefault` on `dragover` and `drop`, the browser opens the dropped file in the tab and replaces Studio. | read (standard behavior); **not driven here** |
| **B-2** | The **macOS floating screenshot thumbnail** is dragged as a file from a temporary location that the system removes later. Web searches found guides saying it can be dropped on "an app that can accept the file type" and Apple forum reports (macOS Tahoe) that dragging it **fails** until the thumbnail setting is toggled. **No source found says what a web page's `drop` event receives** from it. | read (secondary); **not verified** |
| **B-3** | **Product Owner evidence (2026-12-19), by hand, four scenarios, all passed as reported by the Product Owner:** Safari with the floating macOS screenshot thumbnail; Safari with an existing image file from Finder; Chrome with the floating thumbnail; Chrome with an existing file from Finder. The probe log (below) corroborates what it can: a fresh thumbnail arrived as a real `image/png` file (35,753 bytes, PNG signature) and a Finder file arrived the same way; it does not name the browser of each event and holds one thumbnail drop, so the four-way result rests on the Product Owner's report, not on the log. Browser versions were not recorded. The probe server was stopped and no further probe is needed. | **verified by the Product Owner, by hand (Safari and Chrome; versions not recorded)** |

Probe (serves `http://127.0.0.1:47831/`, appends what the page sees to `drop.log` in the folder it runs from; it was started from the session's scratchpad and is stopped when the check is done):

```js
// drop-probe.mjs  —  node drop-probe.mjs
import http from "node:http"; import fs from "node:fs";
const html = `<!doctype html><meta charset=utf-8><title>drop probe</title>
<body style="margin:0;font:16px sans-serif"><div style="position:fixed;inset:0;background:#dde;display:flex;align-items:center;justify-content:center;font-size:28px">DROP HERE</div>
<pre id=o style="position:fixed;left:8px;bottom:8px;margin:0;background:#fff;padding:6px;max-width:90vw;white-space:pre-wrap"></pre>
<script>
const o=document.getElementById('o'); const log=(x)=>{o.textContent=JSON.stringify(x);fetch('/log',{method:'POST',body:JSON.stringify(x)})};
let seen=false;
addEventListener('dragover',e=>{e.preventDefault(); if(!seen){seen=true; log({ev:'dragover',types:[...e.dataTransfer.types],items:[...e.dataTransfer.items].map(i=>({kind:i.kind,type:i.type}))});}});
addEventListener('drop',async e=>{e.preventDefault(); const dt=e.dataTransfer; const files=[...dt.files];
 const out={ev:'drop',types:[...dt.types],items:[...dt.items].map(i=>({kind:i.kind,type:i.type})),files:files.map(f=>({name:f.name,type:f.type,size:f.size}))};
 if(files[0]){const b=new Uint8Array(await files[0].arrayBuffer()); out.firstBytes=[...b.slice(0,8)].map(x=>x.toString(16).padStart(2,'0')).join(''); out.readSize=b.length;}
 out.uri=dt.getData('text/uri-list'); out.text=dt.getData('text/plain'); log(out);});
</script>`;
http.createServer((q,r)=>{ if(q.method==='POST'){let b='';q.on('data',d=>b+=d);q.on('end',()=>{fs.appendFileSync('drop.log',b+'\n');r.end('ok')});return;} r.setHeader('content-type','text/html'); r.end(html);}).listen(47831,'127.0.0.1',()=>console.log('listening on http://127.0.0.1:47831/'));
```

What to look for: after dropping a screenshot thumbnail, `files` holds one entry with a `type` of `image/png` (or similar), a non-zero `size` and `firstBytes` beginning `89504e47`. An empty `files` list, or a failed read, means the thumbnail cannot be a source on that browser. Repeat once in Safari and once in Chrome, once with the floating thumbnail enabled and the drag started **before** it disappears. Also drop one ordinary image file from Finder as a control.

**Result** (`drop.log`, in the order logged; no browser name was logged):

| # | Event | What the page received |
|---|---|---|
| 1 | `dragover` | types `["Files"]`; one item, kind `file`, type `image/png` |
| 2 | `drop` | file `Screenshot 2026-03-22 at 5.25.48 PM.png`, `image/png`, 2,000,924 bytes, read in full, signature `89504e47…`; no `text/uri-list`, no `text/plain` (a **Finder file**, an old screenshot) |
| 3 | `drop` | file `Screenshot 2026-12-19 at 10.01.25 PM.png`, `image/png`, 35,753 bytes, read in full, signature `89504e47…` (**a screenshot taken that evening, so the floating thumbnail**) |
| 4 | `dragover` | as #1 (the probe logs one `dragover` per page load, so this and #5 are two page loads) |
| 5 | `dragover` | as #1 |
| 6 | `drop` | the same 2,000,924-byte Finder file as #2 |

Reading: the page loaded three times. The first load saw a Finder file and a thumbnail. Events 4 to 6 are two further loads: one shows a drag with no drop logged after it, the other a Finder-file drop. **That is consistent with** the thumbnail having been dropped in only one browser, **or** with a thumbnail drag in the other browser that produced no `drop` event. The log cannot tell the two apart. The file name of the thumbnail is the system's own generated screenshot name, which the page may read but Studio will never store or use (spec FR-015).

## 5. Sources

- Claude Code documentation, images (drag and drop, clipboard paste with Ctrl+V on macOS, a path in the prompt), as quoted by [github.com/anthropics/claude-code/issues/22377](https://github.com/anthropics/claude-code/issues/22377); the live page was not opened.
- OpenAI Codex CLI: [features](https://developers.openai.com/codex/cli/features) and [command line options](https://developers.openai.com/codex/cli/reference) (`--image`, pasting into the composer).
- Apple Community, [screenshot dragging not working in macOS Tahoe](https://discussions.apple.com/thread/256136592) (secondary evidence for B-2).
