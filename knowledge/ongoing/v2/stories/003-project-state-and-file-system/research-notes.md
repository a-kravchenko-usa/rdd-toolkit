# 003-project-state-and-file-system — Research notes (Plan)

Raw planning evidence for [02-plan.md](./02-plan.md). Gathered 2026-12-08 on the verification machine: macOS 27.2.1 (Darwin 27.2.0), Node.js 24.22.2, APFS local volume. The probes ran in temporary directories outside the repository (the scratch scripts are reproduced in short form below); nothing in the repository was executed or changed. Node.js 20 and 22 were not probed.

## R-A. What Core's port guarantees today (source inspection, `packages/core/src/initialization/project-file-system.ts`)

- Every read path passes `resolveRead`: safe segments, no normalization change, strictly inside the root. This is **string containment**; it does not stop the kernel from resolving a link in an intermediate component.
- `inspect` / `inspectMetadata` = `lstat(path)`: the final component is not followed, **intermediate components are**.
- `listNames` = `lstat(path)` then `readdir(path)`: a check-then-use pair; a directory replaced by a link between the two is listed through the link.
- `readPrefix` / `digest` open with `O_NOFOLLOW` (final component only).
- Nothing returns modification time; nothing exposes a directory descriptor; nothing watches.

## R-B. Link following and the race-safe options (probe 1)

| Check | Result |
|---|---|
| `lstat("knowledge/a/SECRET")` with `knowledge/a` a link to an outside directory | succeeded (the intermediate link was followed: outside metadata read) |
| `readdir("knowledge/a")` with `knowledge/a` a link | returned the outside directory's names |
| `open(..., O_DIRECTORY \| O_NOFOLLOW)` with an **intermediate** link | opened (O_NOFOLLOW protects only the last component) |
| `open(..., O_DIRECTORY \| O_NOFOLLOW_ANY)` (`0x20000000`, macOS 11+, not in `fs.constants`) with the **final** component a link | `ELOOP` |
| same with an **intermediate** link | `ELOOP` |
| same on real directories under `/private/var/folders/…` and under the home directory (firmlinked `/Users`) | opened |
| `readdir("/dev/fd/<directory fd>")`, `opendir` on it, `lstat("/dev/fd/<fd>/child")` | `ENOTDIR`, `ENOTDIR`, `ENOENT`: macOS's fdesc cannot list or traverse a directory descriptor |

Node exposes no `openat`, `fdopendir`, `fstatat` or `fchdir`. Conclusion: **opening** a directory can be made race-safe against links anywhere in its path; **listing it and reading its children's metadata** can only be done by path.

## R-C. The bracketed examination under an adversarial replacer (probe 2)

Bracket: open the directory with `O_RDONLY | O_DIRECTORY | O_NONBLOCK | O_NOFOLLOW_ANY` and `fstat` it (identity A, descriptor held open so the inode cannot be recycled); `readdir(path)`; open it again the same way and `fstat` (identity B); accept only if both opens succeeded and A equals B.

A worker thread looped as fast as possible: rename the directory aside, put a link to an outside directory holding `SECRET-*` files in its place, remove the link, rename the directory back (replace-and-restore). Over 3 s:

| Outcome | Count |
|---|---|
| bracket refused (first open `ELOOP`/`ENOENT`) | 49,969 |
| bracket discarded (second open failed, identity changed, or listing failed) | 14,413 (10 of which had read outside names) |
| bracket accepted | 148 |
| **accepted but containing outside names** | **3** |
| naive `readdir(path)` in the same loop: listings / listings with outside names | 21,906 / 14,304 |

Conclusion: the bracket rejects every single replacement that is still in place at the second check; a replace-and-restore completed entirely inside one examination's window (here, the duration of one `readdir`) can still pass it. This needs a deliberately timed process with write access to the project, i.e. the same user or a privileged one.

## R-D. The notification mechanism: `fs.watch(root, { recursive: true })` (probe 3, probe 5)

Node uses FSEvents for recursive watching on macOS.

- Creating `knowledge/` and `knowledge/a.md`: events `rename knowledge`, `rename knowledge/a.md` about 12 ms after the change; one historical `change <root name>` event right after the start.
- A change outside the area (`outside-area.txt`) is delivered (to be discarded by prefix).
- A change **behind a link** inside the watched tree is **not** delivered.
- 3,000 file writes produced 3,001 callbacks: Node does not coalesce.
- Renaming the area: `rename knowledge`, `rename k2`.
- Moving the **root** away: one event naming the root; no event for later changes in the moved directory; **a new directory created at the root path then reports its own events** (FSEvents watches a path, not a directory identity).
- A watch **started on a link** reported changes in the link's target (a watch on `knowledge/` would follow a link placed there).
- A watch on a missing path throws `ENOENT` synchronously.
- Under `sandbox-exec` with `(deny mach-lookup (global-name "com.apple.FSEvents"))` the watch starts, then emits an asynchronous `error` with code `EMFILE` and delivers no event: a **real** failure that can be produced without a test seam.

## R-E. Scan cost (probe 4)

Bracketed scanner (two race-safe opens per directory, `readdir`, `lstat` per entry with at most 16 in flight, directories descended one at a time), fixture of 10 entries per directory with 3 subdirectories each and 27-character names; three runs each:

| Entries | Scan | Longest event-loop delay | JSON of the tree | `JSON.stringify` | Heap growth |
|---|---|---|---|---|---|
| 5,000 | 204–220 ms | 1 ms | 292 KB | ≤ 1 ms | ≤ 5 MB |
| 20,000 | 779–853 ms | ≤ 2 ms | 1.17 MB | 2 ms | ≤ 16 MB |
| 50,000 | 2.08–2.20 s | ≤ 3 ms | 2.93 MB | 4–5 ms | ≤ 24 MB |

The repository's own `knowledge/` holds 262 entries, at most 8 path levels deep.

## Probe sketches

```js
// probe 1/2: the race-safe open
const NOFOLLOW_ANY = 0x20000000; // macOS <sys/fcntl.h>
const DIR = fs.constants.O_RDONLY | fs.constants.O_DIRECTORY | fs.constants.O_NONBLOCK | NOFOLLOW_ANY;
const fd = await fsp.open(p, DIR); const a = await fd.stat({ bigint: true });
const names = await fsp.readdir(p);
const fd2 = await fsp.open(p, DIR); const b = await fd2.stat({ bigint: true });
accept = a.dev === b.dev && a.ino === b.ino;

// probe 2: the replacer (worker thread)
fs.renameSync(target, aside); fs.symlinkSync(outside, target); fs.unlinkSync(target); fs.renameSync(aside, target);

// probe 5: a real watcher failure without a seam
// sandbox-exec -p '(version 1)(allow default)(deny mach-lookup (global-name "com.apple.FSEvents"))' node probe5.mjs
```
