# 002-studio-foundation — Research notes (raw, 2026-12-08)

Discovery input for `01-spec.md`. Not authoritative; nothing here is a requirement until it appears in the specification. Queries contained no project data.

## 1. Fastify and its websocket stack (npm registry, read-only, 2026-12-08)

| Package | Version | License | Direct runtime dependencies | Unpacked size |
|---|---|---|---|---|
| `fastify` | 5.12.8 | MIT | 15 (`pino`, `rfdc`, `avvio`, `semver`, `toad-cache`, `find-my-way`, `@fastify/error`, `process-warning`, `abstract-logging`, `light-my-request`, `secure-json-parse`, `@fastify/proxy-addr`, `fast-json-stringify`, `@fastify/ajv-compiler`, `@fastify/fast-json-stringify-compiler`) | 3.0 MB |
| `@fastify/websocket` | 11.3.8 | MIT | 3 (`ws`, `duplexify`, `fastify-plugin`) | 105 KB |
| `@fastify/static` | 11.0.0 | MIT | 7 (`glob`, `fastq`, `@fastify/send`, `@fastify/error`, `fastify-plugin`, `content-disposition`, `@fastify/accept-negotiator`) | 535 KB |
| `ws` | 8.23.1 | MIT | none (engines `node >=10`) | 155 KB |

- Fastify 5 supports Node.js 20+ only (official V5 migration guide); the repository's engines are `^20.19.0 || >=22.12.0`.
- Fastify 5 pairs with `@fastify/websocket` 11 (third-party guide; to be confirmed against release notes in Plan).
- `@fastify/websocket` README: the `onRequest`, `preParsing`, `preValidation` and `preHandler` hooks run before the socket is upgraded, so a request check can refuse an upgrade; after the upgrade, Fastify's own error hooks no longer apply to handler errors.
- Facts bearing on the evaluation (for Plan, not decided here): the shipped package today has **no dependencies** and installs offline from one tarball (`product/distribution.md`), so every runtime dependency must be bundled or otherwise carried inside that tarball; the framework's transitive footprint (about two dozen packages with the plugins above) enlarges that bundle and the license and security review; the alternative of the Node standard HTTP server plus `ws` has a much smaller footprint but leaves routing, static serving and hook ordering to the Toolkit's own code.

## 2. Attack classes for a local server that will later expose a shell

- **Cross-site WebSocket hijacking (CSWSH).** Browsers apply no same-origin policy to WebSocket connections and send cookies; the server must verify `Origin`. Advisory for Vite: GHSA-vg6x-rcgg-rjx6 (CVE-2025-24010, no `Origin` validation on the dev server's WebSocket).
- **Origin allow-list mistakes.** webpack-dev-server CVE-2025-30360: an Origin check that allowed every IP-literal origin let a malicious page reach the server. Lesson: compare the origin exactly (scheme, host, port) with this instance's own origin; never allow "any loopback or IP-looking origin", which would also admit another Studio instance on a different port.
- **DNS rebinding.** A malicious name resolving to 127.0.0.1 makes the attacker's page same-origin with the server; defense is validating the `Host` header against an allow-list. Browsers' newer local-network protections are uneven (bypasses reported with `0.0.0.0`), so they are not relied on. Source: GitHub blog, "Localhost dangers: CORS and DNS rebinding".
- **Other local users and processes.** Loopback binding does not stop any other local process or user from connecting; a per-launch secret is the only control that does (as for Jupyter-style servers). Because Story 012 will expose a full local shell over this channel, the foundation treats the instance as a code-execution surface.
- **Cookie scope.** Cookies are scoped by host, not by port: two instances on `127.0.0.1` at different ports share one cookie jar, so session cookies must not collide or overwrite each other.
- **Credential leakage paths:** process arguments (the launch URL passed to the OS opener is visible to other local users while the opener runs), terminal scrollback and screen sharing, browser history and the `Referer` header, logs, project files that users commit.

References: OWASP WebSocket Security Cheat Sheet; GitHub Security Lab and blog post above; GHSA-vg6x-rcgg-rjx6; CVE-2025-30360; CWE-1385 (missing origin validation in WebSockets).

## 3. Repository facts used

- `rdd agent` and `rdd validate` refuse a directory that is not an initialized project with the existing wording (`the working directory is not an initialized RDD project. Run "rdd init" …`), and Core's invalid-manifest failure. `resolveWorkingDirectory` never searches ancestors.
- `rdd validate` reports only the `init-<16hex>.tmp` name in `.rdd/` among unexpected entries; `.rdd/update.lock` already exists as project-local coordination state (precedent for project-local runtime state).
- The CLI contract has two long-running modes: `handlesInterruption` (signals become an abort; a command that completes keeps its own exit code) and `relaysSignals`; SIGHUP is not routed by either today.
- `apps/studio` is a placeholder (`packageName` only); `apps/sandbox` is the only React/Vite code and is isolated (no production dependency on it).
- The shipped package excludes Studio and has no dependency; `knowledge/fundamental/product/cli.md` states that only `rdd agents` and `rdd agent` execute a process, and the CLI has a guard against network and child-process imports.
