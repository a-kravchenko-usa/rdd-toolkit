# 002-studio-foundation — Gate PA-3: manual Safari and Chrome verification (instructions)

Status: **performed in part by the Product Owner on 2026-12-08 (Safari: opens, identity and Connected, credential removed from the address bar); every other check deferred, not passed, to pre-release stabilization (Issue Q-007); results in `tests/status/TEST-STATUS-by-hand.md`.** The candidate's full `npm-test` gate is unresolved (2909 of 2910; Release Blocker RB-001, deferred by the Product Owner); that does not change this check, which concerns the installed package in two real browsers. Nothing here has been performed by the agent. It is required before the Story completes (plan §7.6, PC-4). Not a rebuild, not an automated test, not part of RB-001.

## The installed candidate

| | |
|---|---|
| Candidate | `rdd-toolkit-0.0.0.tgz`, SHA-256 `f3ccf1dda38ae4847ab673614704ab3088a089f2339f0bb1aa160aa0858e3a5e` (283,917 bytes, 133 entries) |
| Installed (offline, global-style, Node 24.22.2) | `~/rdd-toolkit-evidence/002-studio-foundation/manual/prefix` |
| Executable | `~/rdd-toolkit-evidence/002-studio-foundation/manual/prefix/bin/rdd` |
| Temporary project (initialized with the installed `rdd init`, methodology 2.1.0) | `~/rdd-toolkit-evidence/002-studio-foundation/manual/project` |

All of it lives outside the repository. The install digest was checked against the candidate before installing.

## Procedure (about 10 minutes per browser)

Terminal setup, once per terminal (Node 24.22.2 is the version this candidate was verified on):

```bash
export PATH=/opt/homebrew/Cellar/node@24/24.22.2_2/bin:/usr/bin:/bin
```

```bash
cd ~/rdd-toolkit-evidence/002-studio-foundation/manual/project
```

**Run A, the browser opens by itself** (steps 1 to 4, 7, 8). Set the default browser to the one under test (System Settings → Desktop & Dock → Default web browser), then:

```bash
~/rdd-toolkit-evidence/002-studio-foundation/manual/prefix/bin/rdd studio
```

1. The browser opens on the Studio page by itself.
2. The address bar shows `http://127.0.0.1:<port>/` with **no** `key=` credential.
3. The page shows the project's identity (`project`) and "Connected"; with VoiceOver on (Cmd-F5) both are announced.
4. Light and dark follow the system appearance (toggle it in System Settings → Appearance).
5. Reload the page: it stays connected.
6. In a second terminal (same `export` and `cd`), run the same command: it is refused with "Studio is already running for this project at …". Optional: `rdd init` a second empty temporary folder and start Studio there too; both pages work in one browser profile.
7. DevTools (Safari: Settings → Advanced → Show features for web developers, then Develop → Show Web Inspector): no service worker; no request to any origin other than `127.0.0.1:<port>`; the session cookie shows `HttpOnly`, `SameSite=Strict`, `Path=/`.
8. Ctrl-C in the terminal: the page changes to "Studio has stopped" and the terminal prints the stop notice.

**Run B, the single-use launch address** (the default start does not print it, because the browser opened):

```bash
~/rdd-toolkit-evidence/002-studio-foundation/manual/prefix/bin/rdd studio --no-open
```

Copy the line "Open this address in your browser to start (it works once): …" into a tab of the browser under test: Studio loads. Open the same copied address in a **new tab**: it is **refused**. Ctrl-C to stop.

Repeat once with Safari and once with Google Chrome. Record the browser version, macOS version, and pass/fail of each step. **Do not record** the credential, the cookie value or any personal path.

The results go to `tests/status/TEST-STATUS-by-hand.md`, plus a sanitized copy bound to the SHA-256 above in the candidate's evidence (so the `studio-browsers` claim of `PLATFORMS.md` is satisfied). The agent records them from what you report.

A failed step is classified under `TEST_METHODOLOGY.md` §6; a product defect means a new candidate and every gate again.

## Cleanup

Remove `~/rdd-toolkit-evidence/002-studio-foundation/manual/` when the check is done; the evidence for the candidate stays in `final/`.
